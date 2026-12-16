// Octopus hand-puppet: a left-hand + face tracker sketch.
//
// Your hand becomes an octopus-like creature: the thumb, index, ring, and
// pinky fingers become four wiggly legs (the middle finger has no leg,
// but still sets the body's orientation), the base of the fingers becomes
// the body, and the direction your middle finger points sets the body's
// orientation. The creature's face reacts to your own face (an open
// mouth) and to how hard you shake your hand.
//
// Forked from Golan Levin's p5.js MediaPipe demo. trackerstuff.js is
// unchanged. This sketch does NOT use ARAP-p5 -- the legs are drawn
// directly from the hand landmarks each frame, not deformed from a mesh.
//
// The puppet also has a voice: your microphone is piped through a
// real-time pitch shifter (p5.PitchShifter) and played back live, shifted
// up so it sounds like the creature talking rather than like you. This
// needs the p5.sound library added under Sketch > Libraries in
// OpenProcessing (https://cdn.jsdelivr.net/npm/p5.sound@0.2.0), and, per
// browser autoplay rules, a click or keypress to actually turn the mic on
// -- wear headphones, or the mic will pick up its own playback.

//----------------------------------------------------
// Don't change the names of these global variables.
// They are filled with data in trackerstuff.js.
let handLandmarks;
let faceLandmarks;
let poseLandmarks;
let poseContours;
let myCapture;

//----------------------------------------------------
// Only the left hand and the face are needed; pose is off for performance.
let trackingConfig = {
	doAcquireHandLandmarks: true,
	doAcquirePoseLandmarks: false,
	doAcquirePoseSilhouette: false,
	doAcquireFaceLandmarks: true,
	doAcquireFaceMetrics: true,
	poseModelLiteOrFull: "lite",
	cpuOrGpuString: "GPU",
	maxNumHands: 2,     // 2, so a "Left"-labeled hand can still be found
	                    // even when your other hand is also in view
	maxNumPoses: 1,
	maxNumFaces: 1,
};

//----------------------------------------------------
// Look & feel
const BODY_FILL = '#ff6a1a';            // the creature's normal skin color
const BODY_FILL_DIZZY_TOP = '#9a2fd6';  // gradient top color, when dizzy
const MOUTH_OUTLINE = '#3a0a0a';        // not literal black -- kept, since
                                         // only the black outline was asked
                                         // to be removed from the shapes
const MOUTH_FILL = '#c21f1f';

// Face tracking: how open the jaw needs to be to count as "mouth open"
// (with hysteresis, so the state doesn't flicker right at the edge).
const JAW_OPEN_INDEX = 25;  // index of the "jawOpen" blendshape metric
const JAW_OPEN_ON = 0.42;
const JAW_OPEN_OFF = 0.22;

// Shake detection: hub speed is compared against a fraction of the hand's
// own size, so it reacts the same whether your hand is close to or far
// from the camera.
const SHAKE_ON_RATIO = 0.50;    // start "shaking" once speed exceeds this
const SHAKE_OFF_RATIO = 0.25;   // stop "shaking" once speed drops below this
const DIZZY_AFTER_MS = 1400;    // how long continuous shaking becomes "dizzy"
const SHAKE_SPEED_SMOOTH = 0.5; // smoothing on the speed measurement itself

// Puppet smoothing (0..1): lower = smoother but laggier, for the *visible*
// hand points. Shake detection deliberately uses unsmoothed points instead
// -- smoothing would blunt exactly the fast motion a shake needs to show.
const POSE_SMOOTH = 0.5;

// How strongly the two outer fingers bow outward to avoid crossing the
// inner two. 0 = legs drawn straight to the fingers (may overlap when your
// fingers are held close together).
const LEG_BOW_AMOUNT = 1.0;

// How closely the leg's circles overlap (smaller = more circles, more
// overlap, a more continuous-looking line). This is a fraction of each
// circle's own radius, not a fixed pixel count, so the number of circles
// grows or shrinks on its own as a leg's on-screen length changes.
const LEG_CIRCLE_SPACING = 0.5;

// The wobbly/sketchy-outline effect, shown while your real mouth is open
// (independent of which of the four faces is currently showing). It's a
// hand-drawn-looking line, re-jittered with fresh randomness every frame.
const WOBBLE_HEAD_JITTER = 0.05;  // fraction of head radius
const WOBBLE_LEG_JITTER = 0.045;  // fraction of hand span
const SKETCH_STROKE = [214, 102, 28, 255]; // a clearly-orange dark shade, not near-black

// The rainbow color effect, triggered by pressing 'r': a single pass
// through the rainbow that starts and ends at the exact same orange as the
// creature's own body, rather than looping for as long as the key is held.
// Once triggered it plays out on its own timer -- releasing 'r' early
// doesn't cut it short, and it can't be re-triggered again until it
// finishes. The color ramp itself is built with chroma.js (added under
// Sketch > Libraries): rainbowColorNow() below mixes between two
// neighboring stops with chroma.mix(colorA, colorB, t, 'oklab') --
// blending in OKLab space, a perceptually uniform color space (newer and
// even more even than LCH), so consecutive hues blend at matching
// brightness/vividness instead of some transitions looking muddy or washed
// out relative to others.
const RAINBOW_DURATION_MS = 5000;   // one full start-to-start pass
const RAINBOW_STOPS = buildRainbowStops();

// Builds the stops the rainbow effect mixes between: six colors, one full
// turn around the hue wheel starting and ending on the creature's own
// orange, all held at that same orange's saturation/lightness (only the
// hue changes stop to stop) so every point in the cycle still reads as
// "this creature," just a different color, and stop 0 and stop 6 are
// identical by construction -- not just visually close.
function buildRainbowStops() {
	const [baseHue, sat, light] = chroma(BODY_FILL).hsl();
	const stops = [];
	for (let i = 0; i <= 6; i++) {
		stops.push(chroma.hsl((baseHue + i * 60) % 360, sat, light));
	}
	return stops;
}

// The spiderweb background, shown instead of the camera while toggled on
// with 'b'. Colors approximate a classic red-and-white Halloween web.
const WEB_BG_TOP = '#5a0606';     // background gradient: dark red top
const WEB_BG_BOTTOM = '#1a0202';  // ...to near-black at the corners
const WEB_STRAND = 'rgba(255,255,255,0.85)';
const WEB_RINGS = 7;              // concentric rings radiating out
const WEB_SPOKES = 12;            // straight lines from the center

//----------------------------------------------------
let ready = false;
let LEG_FINGERS;             // set in setup(), see below
let expr = 'default';       // 'default' | 'mouthOpen' | 'shake' | 'dizzy' | 'sad'
let mouthIsOpen = false;
let handSpeedEMA = 0;
let shakeStartMillis = null;
let lastRawHub = null;      // unsmoothed, for shake detection
let smoothedPts = {};       // smoothed screen points, keyed by landmark index
let dHeld = false;          // true while 'd' is held down
let sHeld = false;          // true while 's' is held down
let rainbowActive = false;     // true while the one-shot rainbow is playing
let rainbowStartMillis = null; // when the current pass began
let showWeb = false;           // false = camera background, true = spiderweb
let bHeld = false;             // true while 'b' is held down
let bHeldPrevFrame = false;    // bHeld as of last frame, to detect the press edge

//----------------------------------------------------
// The puppet's voice: your live mic, pitch-shifted up in real time.
const PUPPET_PITCH_SHIFT_SEMITONES = 8; // how many semitones up -- positive = higher/squeakier
let mic;                 // p5.AudioIn -- raw microphone input
let pitchShifter;        // p5.PitchShifter -- shifts mic input up and plays it back live
let micAmp;              // p5.Amplitude -- just for the on-screen level meter, not audible
let audioStarted = false;   // true once the user has granted mic access and playback is live
let audioStatusMsg = "Click the canvas or press any key to give the puppet a voice (wear headphones!)";

//------------------------------------------
async function setup() {
	const cnv = createCanvas(640, 480);
	// Make the canvas focusable, and grab focus immediately, so key
	// presses reach the sketch without needing to click into it first.
	cnv.elt.setAttribute('tabindex', '0');
	cnv.elt.style.outline = 'none';
	cnv.elt.focus();

	// Browsers won't let audio start until the person interacts with the
	// page, so wire a click on the canvas to start the mic (a keypress
	// starts it too -- see keyPressed()). Build the audio graph now, but
	// don't call mic.start() until one of those fires.
	cnv.mousePressed(startPuppetVoice);
	mic = new p5.AudioIn();
	pitchShifter = new p5.PitchShifter();
	micAmp = new p5.Amplitude();
	mic.disconnect();
	mic.connect(pitchShifter);  // mic -> pitch shifter -> speakers/headphones
	mic.connect(micAmp);        // mic -> level meter (silent, just for the on-screen dot)
	pitchShifter.shift(PUPPET_PITCH_SHIFT_SEMITONES);

	await preloadTracker(); // Initialize MediaPipe tasks before starting video / tracking

	myCapture = createCapture(VIDEO);
	myCapture.size(160, 120);
	myCapture.hide();
	initiateTracking();

	// LEG_FINGERS is built here (not at the top of the file) so that it's
	// only evaluated once trackerstuff.js has definitely finished loading
	// and its landmark-index constants (INDEX_FINGER_MCP, etc.) definitely
	// exist. The middle finger is deliberately left out -- it has no leg,
	// only an orientation to give.
	LEG_FINGERS = [
		{ mcp: THUMB_CMC, pip: THUMB_MCP, dip: THUMB_IP, tip: THUMB_TIP },
		{ mcp: INDEX_FINGER_MCP, pip: INDEX_FINGER_PIP, dip: INDEX_FINGER_DIP, tip: INDEX_FINGER_TIP },
		{ mcp: RING_FINGER_MCP, pip: RING_FINGER_PIP, dip: RING_FINGER_DIP, tip: RING_FINGER_TIP },
		{ mcp: PINKY_MCP, pip: PINKY_PIP, dip: PINKY_DIP, tip: PINKY_TIP },
	];

	ready = true;
}

//------------------------------------------
// Turns the puppet's voice on: unlocks the browser's audio system and
// starts the microphone. Guarded on audioStarted so a click and a keypress
// arriving close together (or OS key-repeat) don't re-request the mic.
function startPuppetVoice() {
	if (audioStarted) return;
	audioStarted = true;
	audioStatusMsg = "Requesting microphone...";
	userStartAudio();
	mic.start();
	audioStatusMsg = `Puppet voice is live -- pitched up ${PUPPET_PITCH_SHIFT_SEMITONES} semitones (wear headphones!)`;
}

//------------------------------------------
// Starts the one-shot rainbow pass. Guarded on rainbowActive, both so OS
// key-repeat (which fires keydown over and over while a key is held)
// doesn't restart it every frame, and so it can't be retriggered mid-pass
// -- a second press while it's already running is ignored, not stacked.
function startRainbow() {
	if (rainbowActive) return;
	rainbowActive = true;
	rainbowStartMillis = millis();
}

// Native browser keyboard events, as the primary way of tracking 'd', 's'
// and 'r' -- this bypasses p5's own key handling entirely, in case it's
// not behaving the way it normally would in this environment (as with
// quadraticVertex() earlier). Attached once, at load time.
window.addEventListener('keydown', (e) => {
	startPuppetVoice(); // any key is a valid "user gesture" to unlock audio; no-ops once started
	if (e.key === 'd' || e.key === 'D') dHeld = true;
	if (e.key === 's' || e.key === 'S') sHeld = true;
	if (e.key === 'r' || e.key === 'R') startRainbow();
	if (e.key === 'b' || e.key === 'B') bHeld = true;
});
window.addEventListener('keyup', (e) => {
	if (e.key === 'd' || e.key === 'D') dHeld = false;
	if (e.key === 's' || e.key === 'S') sHeld = false;
	if (e.key === 'b' || e.key === 'B') bHeld = false;
});

// p5's own handlers, kept as a second path to the same flags -- if one
// mechanism doesn't fire in this environment, the other still might.
function keyPressed() {
	startPuppetVoice(); // no-op once already started
	if (key === 'd' || key === 'D') dHeld = true;
	if (key === 's' || key === 'S') sHeld = true;
	if (key === 'r' || key === 'R') startRainbow();
	if (key === 'b' || key === 'B') bHeld = true;
	if (key === 'x' || key === 'X') { // moved off 's', which now means "sad"
		saveCanvas('octopus_hand_puppet', 'png');
	}
}

function keyReleased() {
	if (key === 'd' || key === 'D') dHeld = false;
	if (key === 's' || key === 'S') sHeld = false;
	if (key === 'b' || key === 'B') bHeld = false;
}

// The creature's current rainbow color, for one call during an active pass.
// t runs 0 -> 1 over RAINBOW_DURATION_MS. Instead of moving through
// RAINBOW_STOPS at a constant rate, t is first eased with a smoothstep
// curve (slow at the very start, quicker through the middle, slow again at
// the very end), so the color drifts smoothly out of the starting orange
// and eases back into it rather than sweeping at a flat, mechanical speed.
// Since the smoothstep curve still maps 0->0 and 1->1 exactly, and
// RAINBOW_STOPS' own first and last stops are identical by construction
// (see buildRainbowStops), t=0 and t=1 still land on precisely the
// creature's own orange -- with orange -> yellow -> green -> blue ->
// purple -> red -> orange in between.
//
// The actual blending finds which pair of neighboring stops tEased falls
// between, then mixes only those two with chroma.mix(colorA, colorB, t,
// 'oklab') -- OKLab is a perceptually uniform color space, so the mix
// looks smooth and evenly saturated/bright the whole way through, rather
// than muddying or dimming partway between two very different hues the
// way a plain RGB or HSV blend can.
//
// When the pass completes, rainbowActive is cleared so the next frame's
// draw() falls back to the puppet's normal (non-rainbow) fill -- which is
// the same color the effect just ended on, so there's no visible pop.
function rainbowColorNow() {
	const elapsed = millis() - rainbowStartMillis;
	let t = elapsed / RAINBOW_DURATION_MS;
	if (t >= 1) {
		rainbowActive = false;
		t = 1;
	}
	const tEased = t * t * (3 - 2 * t); // smoothstep: eases in and out, still 0->0 / 1->1

	// tEased in [0,1] maps onto 6 segments between the 7 RAINBOW_STOPS.
	const nSegments = RAINBOW_STOPS.length - 1;
	const scaled = tEased * nSegments;
	const segIndex = Math.min(Math.floor(scaled), nSegments - 1); // clamp at t=1
	const localT = scaled - segIndex; // 0..1 within this one segment

	return chroma.mix(RAINBOW_STOPS[segIndex], RAINBOW_STOPS[segIndex + 1], localT, 'oklab').rgb();
}

//------------------------------------------
function draw() {
	background("white");
	if (!ready) {
		fill(0);
		noStroke();
		textAlign(CENTER, CENTER);
		text("loading...", width / 2, height / 2);
		return;
	}

	// Toggle the background on the press edge of 'b', not every frame it's
	// held. bHeld is set by two separate listeners (see above) that could
	// both fire for one physical press, so the toggle itself happens right
	// here, exactly once per press, by comparing against last frame's state.
	if (bHeld && !bHeldPrevFrame) showWeb = !showWeb;
	bHeldPrevFrame = bHeld;

	if (showWeb) {
		drawWebBackground();
	} else {
		drawVideoBackground();
	}

	drawAudioStatus();

	updateMouthState();

	const raw = findHandLandmarks('Left');
	if (!raw) {
		// Nothing to puppet; reset motion tracking so we don't get a false
		// "shake" the instant a hand reappears.
		smoothedPts = {};
		lastRawHub = null;
		handSpeedEMA = 0;
		shakeStartMillis = null;
		expr = mouthIsOpen ? 'mouthOpen' : 'default';
		// drawStatus(`Show your left hand to the camera.  [d:${dHeld} s:${sHeld} r:${rainbowActive} b:${showWeb ? 'web' : 'cam'}]`);
		return;
	}

	const hand = buildHandGeometry(raw);
	updateShakeState(hand.rawHub, hand.handSpan);
	updateExpr();

	drawLegs(hand);
	drawHead(hand);

	// drawStatus(`expr: ${expr}  [d:${dHeld} s:${sHeld} r:${rainbowActive} b:${showWeb ? 'web' : 'cam'}]`);
}

//------------------------------------------
// Finds the hand MediaPipe labeled `label` ("Left" or "Right"). Falls back
// to the first hand found if that label isn't present, so the puppet still
// works even if handedness gets mislabeled for your camera/mirroring setup.
function findHandLandmarks(label) {
	if (!handLandmarks || !handLandmarks.landmarks || handLandmarks.landmarks.length === 0) {
		return null;
	}
	for (let i = 0; i < handLandmarks.landmarks.length; i++) {
		if (handLandmarks.handednesses[i] === label) {
			return handLandmarks.landmarks[i];
		}
	}
	return handLandmarks.landmarks[0];
}

//------------------------------------------
function mapToScreen(pt) {
	return { x: map(pt.x, 0, 1, width, 0), y: map(pt.y, 0, 1, 0, height) };
}

// Low-pass filters one landmark's screen position across frames, keyed by
// its MediaPipe index, so the drawn puppet doesn't jitter.
function smoothPoint(key, rawScreenPt) {
	const prev = smoothedPts[key];
	if (!prev) {
		smoothedPts[key] = { x: rawScreenPt.x, y: rawScreenPt.y };
		return smoothedPts[key];
	}
	prev.x = lerp(prev.x, rawScreenPt.x, POSE_SMOOTH);
	prev.y = lerp(prev.y, rawScreenPt.y, POSE_SMOOTH);
	return prev;
}

//------------------------------------------
// Reads the joints we need from one detected hand and returns everything
// drawLegs()/drawHead() need: smoothed screen points for the leg fingers,
// a body "hub" and orientation angle, a size (handSpan) to scale everything
// against, and a raw (unsmoothed) hub for shake detection.
function buildHandGeometry(raw) {
	const P = {};
	for (const f of LEG_FINGERS) {
		for (const key of [f.mcp, f.pip, f.dip, f.tip]) {
			P[key] = smoothPoint(key, mapToScreen(raw[key]));
		}
	}
	// The middle finger has no leg, but its MCP and tip are still used to
	// find the hub (with the other three MCPs) and the orientation.
	P[MIDDLE_FINGER_MCP] = smoothPoint(MIDDLE_FINGER_MCP, mapToScreen(raw[MIDDLE_FINGER_MCP]));
	P[MIDDLE_FINGER_TIP] = smoothPoint(MIDDLE_FINGER_TIP, mapToScreen(raw[MIDDLE_FINGER_TIP]));

	const hub = {
		x: (P[INDEX_FINGER_MCP].x + P[MIDDLE_FINGER_MCP].x + P[RING_FINGER_MCP].x + P[PINKY_MCP].x) / 4,
		y: (P[INDEX_FINGER_MCP].y + P[MIDDLE_FINGER_MCP].y + P[RING_FINGER_MCP].y + P[PINKY_MCP].y) / 4,
	};
	const handSpan = dist(P[INDEX_FINGER_MCP].x, P[INDEX_FINGER_MCP].y, P[PINKY_MCP].x, P[PINKY_MCP].y);
	const orientAngle = atan2(P[MIDDLE_FINGER_TIP].y - hub.y, P[MIDDLE_FINGER_TIP].x - hub.x);

	const rawIdxMcp = mapToScreen(raw[INDEX_FINGER_MCP]);
	const rawMidMcp = mapToScreen(raw[MIDDLE_FINGER_MCP]);
	const rawRingMcp = mapToScreen(raw[RING_FINGER_MCP]);
	const rawPinkyMcp = mapToScreen(raw[PINKY_MCP]);
	const rawHub = {
		x: (rawIdxMcp.x + rawMidMcp.x + rawRingMcp.x + rawPinkyMcp.x) / 4,
		y: (rawIdxMcp.y + rawMidMcp.y + rawRingMcp.y + rawPinkyMcp.y) / 4,
	};

	return { P, hub, rawHub, handSpan, orientAngle };
}

//------------------------------------------
function updateShakeState(rawHub, handSpan) {
	if (lastRawHub) {
		const d = dist(rawHub.x, rawHub.y, lastRawHub.x, lastRawHub.y);
		handSpeedEMA = lerp(handSpeedEMA, d, SHAKE_SPEED_SMOOTH);
	}
	lastRawHub = { x: rawHub.x, y: rawHub.y };

	const wasShaking = shakeStartMillis !== null;
	const threshold = handSpan * (wasShaking ? SHAKE_OFF_RATIO : SHAKE_ON_RATIO);
	const shakingNow = handSpeedEMA > threshold;

	if (shakingNow && shakeStartMillis === null) {
		shakeStartMillis = millis();
	} else if (!shakingNow) {
		shakeStartMillis = null;
	}
}

function updateMouthState() {
	if (!trackingConfig.doAcquireFaceLandmarks || !trackingConfig.doAcquireFaceMetrics) return;
	if (!faceLandmarks || !faceLandmarks.faceBlendshapes || !faceLandmarks.faceBlendshapes[0]) return;
	const jawOpen = faceLandmarks.faceBlendshapes[0].categories[JAW_OPEN_INDEX].score;
	if (jawOpen > JAW_OPEN_ON) mouthIsOpen = true;
	else if (jawOpen < JAW_OPEN_OFF) mouthIsOpen = false;
}

// Priority: holding 'd' or 's' overrides everything else. Otherwise, being
// dizzy (from a prolonged shake) beats a mid-shake, which beats a real open
// mouth, which beats the default.
function updateExpr() {
	if (dHeld) {
		expr = 'dizzy';
		return;
	}
	if (sHeld) {
		expr = 'sad';
		return;
	}
	if (shakeStartMillis !== null && millis() - shakeStartMillis > DIZZY_AFTER_MS) {
		expr = 'dizzy';
	} else if (shakeStartMillis !== null) {
		expr = 'shake';
	} else if (mouthIsOpen) {
		expr = 'mouthOpen';
	} else {
		expr = 'default';
	}
}

// Interpolates along a chain of {t, pos} anchors, sorted by t. Used to find
// a point at any fraction along a leg, not just at its five real joints.
function piecewiseLerp(anchors, t) {
	for (let i = 0; i < anchors.length - 1; i++) {
		const a = anchors[i], b = anchors[i + 1];
		if (t >= a.t && t <= b.t) {
			const localT = (b.t === a.t) ? 0 : (t - a.t) / (b.t - a.t);
			return { x: lerp(a.pos.x, b.pos.x, localT), y: lerp(a.pos.y, b.pos.y, localT) };
		}
	}
	return anchors[anchors.length - 1].pos;
}

// A hand-drawn-looking ring around the head: a circle whose radius is
// re-randomized at every sampled angle, redrawn fresh every frame (via
// random()), so it visibly jitters rather than just looking rough once.
function drawSketchyHeadOutline(R) {
	const N = 28;
	const jitter = R * WOBBLE_HEAD_JITTER;
	noFill();
	stroke(...SKETCH_STROKE);
	strokeWeight(2);
	beginShape();
	for (let i = 0; i <= N; i++) {
		const a = (i / N) * TWO_PI;
		const rr = R + random(-jitter, jitter);
		vertex(cos(a) * rr, sin(a) * rr);
	}
	endShape(CLOSE);
}

// The same idea, traced along one leg's spine (its bowed centerline)
// instead of a circle, so each tentacle gets its own squiggly line.
function drawSketchyLegOutline(anchors, amp, Lx, Ly, handSpan) {
	const N = 16;
	const jitter = handSpan * WOBBLE_LEG_JITTER;
	noFill();
	stroke(...SKETCH_STROKE);
	strokeWeight(2);
	beginShape();
	for (let k = 0; k <= N; k++) {
		const t = k / N;
		const base = piecewiseLerp(anchors, t);
		const bowAmt = amp * sin(t * PI);
		const x = base.x + bowAmt * Lx + random(-jitter, jitter);
		const y = base.y + bowAmt * Ly + random(-jitter, jitter);
		vertex(x, y);
	}
	endShape();
}

//------------------------------------------
// Draws the four legs (thumb, index, ring, pinky) as an unbroken chain of
// overlapping circles, tapering from wide at the body to narrow at the tip.
// The number of circles isn't fixed -- it's recomputed every frame from
// each leg's current on-screen length, so the chain stays continuous
// whether the leg is stretched out or curled up close to the body. The two
// outer fingers bow outward partway along their length, so their legs
// don't cross the inner two when your fingers are close together.
function drawLegs(hand) {
	const { P, hub, handSpan, orientAngle } = hand;
	const lateralAngle = orientAngle + HALF_PI;
	const Lx = cos(lateralAngle);
	const Ly = sin(lateralAngle);

	// How far each finger sits to one side of the hand's centerline, so we
	// know which fingers are "outer" and need to bow out, without hardcoding
	// which finger that is.
	const lat = LEG_FINGERS.map(f => (P[f.tip].x - hub.x) * Lx + (P[f.tip].y - hub.y) * Ly);
	const latMean = (lat[0] + lat[1] + lat[2] + lat[3]) / 4;

	noStroke();
	const legFill = rainbowActive ? rainbowColorNow() : null;
	if (legFill) fill(...legFill); else fill(BODY_FILL);

	for (let i = 0; i < LEG_FINGERS.length; i++) {
		const f = LEG_FINGERS[i];
		const amp = LEG_BOW_AMOUNT * (lat[i] - latMean);

		// Anchors at the leg's five real joints; everything else is found
		// by interpolating between them.
		const anchors = [
			{ t: 0, pos: hub },
			{ t: 0.22, pos: P[f.mcp] },
			{ t: 0.55, pos: P[f.pip] },
			{ t: 0.80, pos: P[f.dip] },
			{ t: 1, pos: P[f.tip] },
		];

		// Approximate the leg's on-screen length by summing the straight-line
		// distances between those anchors (close enough, since the bow is mild).
		let arcLen = 0;
		for (let a = 0; a < anchors.length - 1; a++) {
			arcLen += dist(anchors[a].pos.x, anchors[a].pos.y, anchors[a + 1].pos.x, anchors[a + 1].pos.y);
		}

		// Pick enough circles that neighbors overlap by LEG_CIRCLE_SPACING,
		// using the leg's mid-length radius as a stand-in for its average size.
		const midRadius = handSpan * 0.22;
		const spacing = max(midRadius * LEG_CIRCLE_SPACING, 1);
		const nCircles = max(6, ceil(arcLen / spacing) + 1);

		for (let k = 0; k < nCircles; k++) {
			const t = k / (nCircles - 1);
			const base = piecewiseLerp(anchors, t);
			const bowAmt = amp * sin(t * PI); // 0 at the hub and the tip, peaks mid-leg
			const x = base.x + bowAmt * Lx;
			const y = base.y + bowAmt * Ly;
			const r = handSpan * (0.30 - 0.14 * t); // tapers from hub to tip
			circle(x, y, r * 2);
		}

		// A wobbly, hand-sketched line down the leg, shown while your real
		// mouth is open -- independent of whichever face is currently showing.
		if (mouthIsOpen) {
			drawSketchyLegOutline(anchors, amp, Lx, Ly, handSpan);
			if (legFill) fill(...legFill); else fill(BODY_FILL); // restore after noFill()/stroke() above
			noStroke();      // ...and stroke(), for the next leg's beads
		}
	}
}

//------------------------------------------
function drawHead(hand) {
	const { hub, handSpan, orientAngle } = hand;
	const R = handSpan * 0.72;

	push();
	translate(hub.x, hub.y);
	rotate(orientAngle + HALF_PI); // the creature's "up" follows the middle finger

	noStroke();
	if (rainbowActive) {
		fill(...rainbowColorNow());
	} else if (expr === 'dizzy') {
		fill(255); // dummy; overwritten by the gradient below
		const g = drawingContext.createLinearGradient(0, -R, 0, R);
		g.addColorStop(0, BODY_FILL_DIZZY_TOP);
		g.addColorStop(1, BODY_FILL);
		drawingContext.fillStyle = g;
	} else {
		fill(BODY_FILL);
	}
	circle(0, 0, R * 2);

	if (mouthIsOpen) {
		drawSketchyHeadOutline(R);
	}

	drawEyes(R);
	drawMouth(R);
	pop();
}

function drawEyes(R) {
	const eyeR = R * 0.30;
	const ex = R * 0.34;
	const ey = -R * 0.02;

	// Pupil highlight offset within each eye. Normally both eyes look the
	// same way; when dizzy, they point in different directions.
	let hlLeft = [-eyeR * 0.30, -eyeR * 0.32];
	let hlRight = [-eyeR * 0.30, -eyeR * 0.32];
	if (expr === 'dizzy') {
		hlLeft = [-eyeR * 0.30, eyeR * 0.35];
		hlRight = [eyeR * 0.10, -eyeR * 0.35];
	}

	noStroke();
	fill(15, 5, 5);
	circle(-ex, ey, eyeR * 2);
	circle(ex, ey, eyeR * 2);

	fill(255);
	circle(-ex + hlLeft[0], ey + hlLeft[1], eyeR * 0.85);
	circle(ex + hlRight[0], ey + hlRight[1], eyeR * 0.85);
}

// Draws a quadratic-bezier curve using only vertex() -- some p5 builds
// don't expose quadraticVertex()/bezierVertex(), so this avoids relying on it.
function quadCurve(x0, y0, cx, cy, x1, y1, steps = 14) {
	beginShape();
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const mt = 1 - t;
		vertex(mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
			mt * mt * y0 + 2 * mt * t * cy + t * t * y1);
	}
	endShape();
}

function drawMouth(R) {
	const my = R * 0.40;
	strokeCap(ROUND);

	if (expr === 'mouthOpen' || expr === 'shake') {
		const w = expr === 'shake' ? R * 0.62 : R * 0.42;
		const h = expr === 'shake' ? R * 0.48 : R * 0.30;
		stroke(MOUTH_OUTLINE);
		strokeWeight(R * 0.06);
		fill(MOUTH_FILL);
		ellipse(0, my, w, h);
		return;
	}

	noFill();
	stroke(MOUTH_OUTLINE);
	strokeWeight(R * 0.05);
	if (expr === 'dizzy' || expr === 'sad') {
		// a worried frown: corners down, middle up
		quadCurve(-R * 0.22, my + R * 0.10, 0, my - R * 0.14, R * 0.22, my + R * 0.10);
	} else {
		// the default smile: corners up, middle down
		quadCurve(-R * 0.26, my, 0, my + R * 0.22, R * 0.26, my);
	}
}

//------------------------------------------
function drawStatus(msg) {
	noStroke();
	fill(0);
	textSize(12);
	textAlign(LEFT, BOTTOM);
	text(msg, 10, height - 10);
}

//------------------------------------------
// A second status line, just above the main one, for the puppet's voice:
// before the mic is on, the click/keypress prompt; once it's live, a small
// dot whose brightness tracks the live mic level, so it's visually obvious
// the voice is actually picking up sound (not just "on" but silent/stuck).
function drawAudioStatus() {
	noStroke();
	fill(0);
	textSize(12);
	textAlign(LEFT, BOTTOM);
	//text(audioStatusMsg, 10, height - 26);
	if (audioStarted) {
		const level = constrain(micAmp.getLevel() * 3.0, 0, 1);
		fill(lerpColor(color(120), color('#ff6a1a'), level));
		circle(width - 16, height - 30, 12);
	}
}

//------------------------------------------
function drawVideoBackground() {
	push();
	translate(width, 0);
	scale(-1, 1);
	tint(255, 255, 255, 72);
	image(myCapture, 0, 0, width, height);
	tint(255);
	pop();
}

//------------------------------------------
// A spiderweb background, drawn procedurally (no image asset): a dark red
// radial vignette behind straight spokes from the center and concentric
// "rings" whose segments bow gently outward between spokes, the way a real
// web's silk sags between anchor threads -- rather than perfect circles.
function drawWebBackground() {
	const cx = width / 2;
	const cy = height * 0.18; // center pulled up, so the web reads like it's
	                          // anchored above the frame, as in a doorway corner
	const maxR = dist(cx, cy, 0, height); // reaches the farthest corner

	push();
	// Radial gradient: dark red near the center, fading toward near-black
	// at the edges -- drawn with the canvas API directly, the same way the
	// dizzy expression's gradient is, since p5 has no built-in radial fill.
	const g = drawingContext.createRadialGradient(cx, cy, 0, cx, cy, maxR);
	g.addColorStop(0, WEB_BG_TOP);
	g.addColorStop(1, WEB_BG_BOTTOM);
	drawingContext.fillStyle = g;
	noStroke();
	rect(0, 0, width, height);

	// Spokes: straight lines from the center out past every screen edge.
	stroke(WEB_STRAND);
	strokeWeight(2);
	const spokeEnds = [];
	for (let i = 0; i < WEB_SPOKES; i++) {
		const a = (i / WEB_SPOKES) * TWO_PI;
		const ex = cx + cos(a) * maxR;
		const ey = cy + sin(a) * maxR;
		spokeEnds.push({ x: ex, y: ey, a });
		line(cx, cy, ex, ey);
	}

	// Rings: for each radius, connect consecutive spokes with a curve that
	// bows slightly outward (away from the center) instead of a straight
	// chord, which is what gives a real web's silk its sagging look.
	noFill();
	strokeWeight(1.5);
	for (let r = 1; r <= WEB_RINGS; r++) {
		const ringR = (r / WEB_RINGS) * maxR;
		for (let i = 0; i < WEB_SPOKES; i++) {
			const a0 = spokeEnds[i].a;
			const a1 = spokeEnds[(i + 1) % WEB_SPOKES].a + (i + 1 === WEB_SPOKES ? TWO_PI : 0);
			const x0 = cx + cos(a0) * ringR, y0 = cy + sin(a0) * ringR;
			const x1 = cx + cos(a1) * ringR, y1 = cy + sin(a1) * ringR;
			const midA = (a0 + a1) / 2;
			const bowR = ringR * 1.08; // pushed outward past the chord's midpoint
			const cxr = cx + cos(midA) * bowR, cyr = cy + sin(midA) * bowR;
			quadCurve(x0, y0, cxr, cyr, x1, y1, 6);
		}
	}
	pop();
}