let myCamera;
let stars = [];
let camReady = false;     
let unitStar = [];       
let starLayer; 
let layerCtx;          
let dpr = 1;             
let spriteCache = new Map();
let HIST_CAP = 0;        
let target = { x: 320, y: 240 }; 
let mouseActive = false;  

const NUM_STARS        = 1050;
const PIXEL_SIZE       = 4;   
const HEAD_UNITS_MIN   = 2;  
const HEAD_UNITS_MAX   = 2;
const SPEED_MIN        = 4;    // pixels per frame
const SPEED_MAX        = 8;
const TRAIL_MIN        = 10;   // number of little stars in the trail
const TRAIL_MAX        = 32;
const SPACING_MIN      = 1;  
const SPACING_MAX      = 2;
const POSTERIZE_LEVELS = 10;
const ALPHA_STEPS      = 4;    
const DITHER_START     = 0.55;
const COLOR_SMOOTH     = 0.3;
const MARGIN           = 40;
const FALLBACK_COLOR   = { r: 70, g: 70, b: 90 };

// ---------- Spiral settings ----------
const SPIRAL_DIR   = 1;    
const PITCH_MIN    = 0.10; 
const PITCH_MAX    = 0.35; 
const FAR_PULL     = 300; 
const MAX_TURN     = 0.35; 
const CORE_RADIUS  = 12;    
const KILL_MARGIN  = 150;
const FOLLOW_EASE  = 0.12;
const MAX_AGE      = 2400; 
const WARMUP       = 180;   

// ---------- Star-shape settings ----------
const STAR_POINTS = 5;   
const STAR_INNER  = 0.45;
const STAR_SCALE  = 0.8;
const STAR_SPIN   = 0.04;

function setup() {
    createCanvas(640, 480, WEBGL);
    myCamera = createCapture(VIDEO, { flipped: true }); // mirrored webcam
    myCamera.hide();

    starLayer = createGraphics(width, height);
    layerCtx = starLayer.drawingContext;
    dpr = starLayer.pixelDensity();

    for (let k = 0; k < STAR_POINTS * 2; k++) {
        const a = -HALF_PI + k * PI / STAR_POINTS;
        const r = (k % 2 === 0) ? 1 : STAR_INNER;
        unitStar.push({ x: cos(a) * r, y: sin(a) * r });
    }

    HIST_CAP = ceil(TRAIL_MAX * SPACING_MAX * PIXEL_SIZE / SPEED_MIN) + 2;

    target.x = width / 2;
    target.y = height / 2;
    randomSeed(12345);

    for (let i = 0; i < NUM_STARS; i++) {
        const s = {};
        s.histX = new Float32Array(HIST_CAP);
        s.histY = new Float32Array(HIST_CAP);
        randomizeStar(s);
        // Initial stars start anywhere, already heading around the centre.
        placeStar(s, random(width), random(height));
        stars.push(s);
    }

    // Run the motion for a few seconds (without drawing) so the sketch opens
    // on a fully formed whirlpool instead of stars just starting to curve.
    for (let f = 0; f < WARMUP; f++) {
        for (const s of stars) updateStar(s);
    }
}

function mouseMoved()   { mouseActive = true; }
function mouseDragged() { mouseActive = true; }

function draw() {
    updateCameraPixels();
    if (mouseActive && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
        target.x = lerp(target.x, mouseX, FOLLOW_EASE);
        target.y = lerp(target.y, mouseY, FOLLOW_EASE);
    }

    for (const s of stars) updateStar(s);
	
    layerCtx.setTransform(1, 0, 0, 1, 0, 0);
    layerCtx.globalAlpha = 1;
    layerCtx.fillStyle = '#000';
    layerCtx.fillRect(0, 0, layerCtx.canvas.width, layerCtx.canvas.height);

    for (const s of stars) drawPixelStar(s);

    layerCtx.setTransform(1, 0, 0, 1, 0, 0);
    layerCtx.globalAlpha = 1;

    background(0);
    push();
    translate(-width / 2, -height / 2);
    image(starLayer, 0, 0, width, height);
    pop();
}

// ---------------------------------------------------------------------------
// WEBCAM PIXEL SAMPLING
// ---------------------------------------------------------------------------

function updateCameraPixels() {
    camReady = false;
    if (!myCamera || !myCamera.elt) return;
    if (myCamera.elt.readyState < 2) return;            // 2 = HAVE_CURRENT_DATA
    if (myCamera.width === 0 || myCamera.height === 0) return;

    myCamera.loadPixels();
    camReady = !!myCamera.pixels &&
               myCamera.pixels.length >= myCamera.width * myCamera.height * 4;
}

function sampleCanvasColor(x, y) {
    if (!camReady) return FALLBACK_COLOR;
    const cx = x * myCamera.width / width;
    const cy = y * myCamera.height / height;
    return getColorInCameraAtLoc(cx, cy);
}

function getColorInCameraAtLoc(x, y) {
    let xa = floor(constrain(x, 0, myCamera.width - 1));
    let ya = floor(constrain(y, 0, myCamera.height - 1));
    let indexa = (ya * myCamera.width + xa) * 4;
    let r = myCamera.pixels[indexa];
    let g = myCamera.pixels[indexa + 1];
    let b = myCamera.pixels[indexa + 2];
    return { r: r, g: g, b: b };
}

function posterize(c) {
    if (POSTERIZE_LEVELS < 2) return c;
    const step = 255 / (POSTERIZE_LEVELS - 1);
    return {
        r: round(c.r / step) * step,
        g: round(c.g / step) * step,
        b: round(c.b / step) * step
    };
}

function randomizeStar(s) {
    const pitch    = random(PITCH_MIN, PITCH_MAX);
    s.cosP         = cos(pitch);
    s.sinP         = sin(pitch);
    s.speed        = random(SPEED_MIN, SPEED_MAX);
    s.core         = CORE_RADIUS * random(0.6, 1.4);
    s.units        = floor(random(HEAD_UNITS_MIN, HEAD_UNITS_MAX + 1));
    s.trailCount   = floor(random(TRAIL_MIN, TRAIL_MAX + 1));
    s.spacing      = PIXEL_SIZE * random(SPACING_MIN, SPACING_MAX);
    s.maxLag       = ceil(s.trailCount * s.spacing / s.speed); // frames back to trail end
    s.rot          = (STAR_SPIN === 0) ? 0 : random(TWO_PI);
    s.spin         = random(-STAR_SPIN, STAR_SPIN);
    s.phase        = random(TWO_PI);
    s.twinkleSpeed = random(0.1, 0.35);
    s.headCol      = { r: FALLBACK_COLOR.r, g: FALLBACK_COLOR.g, b: FALLBACK_COLOR.b };
    s.colorPrimed  = false;
    s.dying        = false;
    s.drain        = 0;
    s.age          = 0;
}

// Put a star at (x, y) and start a fresh trail.
function placeStar(s, x, y) {
    s.x = x;
    s.y = y;
    s.hHead = 0;
    s.hLen = 0;
    recordPosition(s);
}

function startDraining(s) {
    s.dying = true;
    s.drain = 0;
}

function updateStar(s) {
    s.rot += s.spin; // the little star shapes slowly rotate
    s.age++;

    // Draining: the head has reached the centre. It stays put while its
    // trail keeps flowing forward into it; once the whole trail has been
    // swallowed, the star respawns at an edge.
    if (s.dying) {
        s.drain++;
        if (s.drain > min(s.maxLag, s.hLen)) respawnStar(s);
        return;
    }

    // Spiral movement, in polar coordinates around the spiral centre
    const dx = s.x - target.x;
    const dy = s.y - target.y;
    let r = Math.sqrt(dx * dx + dy * dy);
    if (r < s.core) { startDraining(s); return; } // reached the centre

    let theta = Math.atan2(dy, dx);

    const turn = min(s.speed * s.cosP / r, MAX_TURN);
    theta += SPIRAL_DIR * turn;

    r -= s.speed * s.sinP * (1 + r / FAR_PULL);
    r = max(r, s.core * 0.5);

    s.x = target.x + Math.cos(theta) * r;
    s.y = target.y + Math.sin(theta) * r;

    recordPosition(s);
	
    if (s.x < -KILL_MARGIN || s.x > width + KILL_MARGIN ||
        s.y < -KILL_MARGIN || s.y > height + KILL_MARGIN) {
        startDraining(s);
        return;
    }

    if (camReady) {
        const col = sampleCanvasColor(s.x, s.y);
        if (!s.colorPrimed) {
            s.headCol = { r: col.r, g: col.g, b: col.b };
            s.colorPrimed = true;
        } else {
            s.headCol.r = lerp(s.headCol.r, col.r, COLOR_SMOOTH);
            s.headCol.g = lerp(s.headCol.g, col.g, COLOR_SMOOTH);
            s.headCol.b = lerp(s.headCol.b, col.b, COLOR_SMOOTH);
        }
    }

    if (s.age > MAX_AGE) respawnStar(s);
}

function respawnStar(s) {
    randomizeStar(s);
    let x, y;
    const side = floor(random(4));
    if (side === 0)      { x = random(width); y = -MARGIN; }          
    else if (side === 1) { x = width + MARGIN; y = random(height); }  
    else if (side === 2) { x = random(width); y = height + MARGIN; }  
    else                 { x = -MARGIN; y = random(height); }        
    placeStar(s, x, y);
}

function recordPosition(s) {
    s.hHead = (s.hHead + 1) % HIST_CAP;
    s.histX[s.hHead] = s.x;
    s.histY[s.hHead] = s.y;
    if (s.hLen < HIST_CAP) s.hLen++;
}

// Index of the position recorded k frames ago (k = 0 is the newest).
function historyIndex(s, k) {
    return (s.hHead - k + HIST_CAP) % HIST_CAP;
}

function drawPixelStar(s) {
    const rc = Math.cos(s.rot);
    const rs = Math.sin(s.rot);

    for (let i = s.trailCount; i >= 1; i--) {
        const t = i / s.trailCount; 

        if (t > DITHER_START && i % 2 === 1) continue;

        const k = round(i * s.spacing / s.speed) - s.drain;
        if (k <= 0 && s.dying) continue;
        if (k < 0 || k >= s.hLen) continue;

        const idx = historyIndex(s, k);
        const px = s.histX[idx];
        const py = s.histY[idx];
        if (px < -MARGIN || px > width + MARGIN || py < -MARGIN || py > height + MARGIN) continue;

        // Trail stars are smaller than the head and shrink in whole-cell steps.
        const units = max(1, round((s.units - 1) * (1 - t)));

        // Colour comes live from the webcam under this star, posterized.
        const c = posterize(sampleCanvasColor(px, py));

        // Opacity falls off in ALPHA_STEPS hard steps rather than a smooth fade.
        const a = ceil((1 - t) * ALPHA_STEPS) / ALPHA_STEPS;

        stampStar(snapToCell(px), snapToCell(py), units * PIXEL_SIZE * STAR_SCALE,
                  rc, rs, c, a);
    }

    if (s.dying) return; // the head has vanished into the centre

    // --- Head: the biggest star, in the smoothed webcam colour.
    const hc = posterize(s.headCol);
    const cx = snapToCell(s.x);
    const cy = snapToCell(s.y);
    stampStar(cx, cy, s.units * PIXEL_SIZE * STAR_SCALE, rc, rs, hc, 1);

    const tw = 0.5 + 0.5 * Math.sin(frameCount * s.twinkleSpeed + s.phase); // 0..1
    if (tw > 0.75) {
        const off = s.units * PIXEL_SIZE * STAR_SCALE + PIXEL_SIZE;
        const r = PIXEL_SIZE * 0.6;
        stampStar(cx + off, cy, r, rc, rs, hc, 0.8); // right
        stampStar(cx - off, cy, r, rc, rs, hc, 0.8); // left
        stampStar(cx, cy - off, r, rc, rs, hc, 0.8); // up
        stampStar(cx, cy + off, r, rc, rs, hc, 0.8); // down
    }
}


function snapToCell(v) {
    return (floor(v / PIXEL_SIZE) + 0.5) * PIXEL_SIZE;
}


function stampStar(cx, cy, radius, rc, rs, col, a) {
    const spr = getSprite(col, radius);
    layerCtx.globalAlpha = a;
    layerCtx.setTransform(dpr * rc, dpr * rs, -dpr * rs, dpr * rc, cx * dpr, cy * dpr);
    layerCtx.drawImage(spr.canvas, -spr.half, -spr.half, spr.size, spr.size);
}


function getSprite(col, radius) {
    let r = Math.round(col.r), g = Math.round(col.g), b = Math.round(col.b);
    if (POSTERIZE_LEVELS < 2) {
        r = r & 0xF8; g = g & 0xF8; b = b & 0xF8; 
    }
    const rad = Math.round(radius * 4) / 4;
    const key = r + ',' + g + ',' + b + ',' + rad;
    let spr = spriteCache.get(key);
    if (spr) return spr;

    if (spriteCache.size > 5000) spriteCache.clear(); 

    const size = rad * 2 + 2;             
    const half = size / 2;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.ceil(size * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / size, canvas.height / size);
    ctx.translate(half, half);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.beginPath();
    for (let k = 0; k < unitStar.length; k++) {
        const p = unitStar[k];
        if (k === 0) ctx.moveTo(p.x * rad, p.y * rad);
        else ctx.lineTo(p.x * rad, p.y * rad);
    }
    ctx.closePath();
    ctx.fill();

    spr = { canvas: canvas, size: size, half: half };
    spriteCache.set(key, spr);
    return spr;
}