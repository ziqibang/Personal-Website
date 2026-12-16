// =====================================================================
//  VERSION 4 — EMO: THORNED STARBURSTS, SHARD STARS
//
//  Each generation reads the drawing before it adds to it:
//
//   1. FIND THE EMPTIEST SPOT   Pick the point farthest from every existing
//      line. A sparkle star goes here (bigger room = bigger star), and a
//      starburst explodes out from around it.
//   2. DLA PROBE                Random walkers start around that point and
//      wander until they touch an existing line, where they freeze. They
//      land on the parts of the old drawing that are exposed to the point.
//   3. SPACE COLONIZATION       The landing points are grouped by direction.
//      Each group grows one spike, steered toward where its walkers landed.
//   4. FLY UNTIL YOU HIT        Each spike keeps flying past its target until
//      it nearly touches an older line, so its length comes from the history.
//   5. DRAW                     Each spike is a bundle of continuous strands
//      that twist like a silk ribbon. Big empty spaces make wide ribbons;
//      cramped ones make thin needles. The bundle narrows near old lines.
//
//  Black lines on white. Every stroke is one unbroken polyline.
//  Keys:  R new drawing · SPACE pause
// =====================================================================

const W = 816, H = 1056;   // US Letter portrait at 96 dpi
const MARGIN = 0;          // no border: the drawing runs to the edge of the paper
const GAP = 5;             // how close new lines may come to old ones
const STOP = 46;           // keep going until no empty spot is wider than this (px)
const MAX_GEN = 80;        // safety cap on the number of bursts

let memory;                // spatial grid of points on every line drawn so far
let lines = [];            // every polyline, for drawing and SVG export
let gen = 0, done = false, paused = false, seedVal;

// ---------------------------------------------------------------- memory
class Memory {
  constructor(cell) { this.cell = cell; this.grid = new Map(); }
  add(x, y) {
    const k = Math.floor(x / this.cell) + ',' + Math.floor(y / this.cell);
    if (!this.grid.has(k)) this.grid.set(k, []);
    this.grid.get(k).push([x, y]);
  }
  // distance to the nearest remembered point (capped at r)
  dist(x, y, r) {
    let best = r;
    const c = this.cell, n = Math.ceil(r / c);
    const cx = Math.floor(x / c), cy = Math.floor(y / c);
    for (let i = cx - n; i <= cx + n; i++) {
      for (let j = cy - n; j <= cy + n; j++) {
        const b = this.grid.get(i + ',' + j);
        if (b) for (const p of b) best = Math.min(best, Math.hypot(p[0] - x, p[1] - y));
      }
    }
    return best;
  }
}

function remember(pts) {
  lines.push(pts);
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 2));
    for (let k = 0; k <= n; k++) memory.add(lerp(x1, x2, k / n), lerp(y1, y2, k / n));
  }
}

function inside(x, y) {
  return x > MARGIN && x < W - MARGIN && y > MARGIN && y < H - MARGIN;
}

// ---------------------------------------------------------------- p5
function setup() {
  createCanvas(W, H);
  // buttons under the drawing (they work even when key presses don't reach the sketch)
  const exportBtn = createButton('Export SVG');
  exportBtn.mousePressed(exportSVG);
  const newBtn = createButton('New drawing');
  newBtn.mousePressed(restart);
  recordBtn = createButton('Record video');
  recordBtn.mousePressed(recordDrawing);
  const gifBtn = createButton('Save GIF');
  gifBtn.mousePressed(recordGif);
  for (const b of [exportBtn, newBtn, recordBtn, gifBtn]) b.style('margin', '8px 8px 8px 0').style('padding', '8px 16px').style('font-size', '15px');
  restart();
}

function restart() {
  seedVal = floor(random(1e9));
  randomSeed(seedVal);
  memory = new Memory(10);
  lines = [];
  drawn = 0;
  gen = 0;
  done = false;
  // generation 0: one long sweeping silk ribbon across the page
  const pts = [];
  const y0 = random(0.6, 0.8) * H, y1 = random(0.2, 0.4) * H;
  for (let t = 0; t <= 1.0001; t += 0.005) {
    pts.push([
      lerp(MARGIN, W - MARGIN, t),        // the opening ribbon runs edge to edge
      lerp(y0, y1, t) + sin(t * PI * 1.3 + 0.4) * 110,
    ]);
  }
  ribbon(pts, 45, 18, 420, true).forEach(remember);   // true = the original smooth silk, no thorns
}

let drawn = 0;   // how many lines are already on the canvas

// resizing can clear the canvas, so draw every line again
function windowResized() {
  drawn = 0;
}

function draw() {
  if (!done && !paused) generation();
  if (drawn === 0) background(255);
  noFill();
  stroke(0);
  strokeWeight(0.7);
  for (; drawn < lines.length; drawn++) {   // only the lines added since the last frame
    const pts = lines[drawn];
    beginShape();
    for (const p of pts) vertex(p[0], p[1]);
    endShape();
  }
  // when the drawing is finished, hold the final image for 2 seconds, then stop recording
  if (recorder && recorder.state === 'recording' && done) {
    if (!holdUntil) holdUntil = millis() + 2000;
    else if (millis() > holdUntil) recorder.stop();
  }
}

// ---------------------------------------------------------------- video recording
// Uses the browser's built-in MediaRecorder: the canvas is captured every frame
// while the drawing grows, and the video downloads automatically when it's done.
let recorder = null, recordBtn, holdUntil = 0;

function recordDrawing() {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }   // click again to stop early
  const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4;codecs=avc1', 'video/mp4'];
  const mimeType = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mimeType) { alert('This browser cannot record video. Try Chrome or Firefox.'); return; }

  restart();                                         // record a fresh drawing from the first line
  const stream = document.querySelector('canvas').captureStream(30);
  const chunks = [];
  recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 12000000 });
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType });
    recordBtn.html('Record video');
    if (blob.size === 0) {                          // the browser recorded nothing
      alert('Your browser recorded an empty video. Use the "Save GIF" button instead.');
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `starbursts_${seedVal}.${mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'}`;
    a.click();
  };
  holdUntil = 0;
  recorder.start(250);                               // hand over data every 0.25 s (an empty file otherwise, in some browsers)
  recordBtn.html('Stop recording');
}

// Backup: p5's built-in saveGif. It renders the frames itself, so it works in
// every browser (and in the p5 web editor). One frame = one starburst.
function recordGif() {
  restart();
  saveGif(`starbursts_${seedVal}`, MAX_GEN + 30, { units: 'frames', delay: 0 });
}

// ---------------------------------------------------------------- one generation
function generation() {
  const S = emptiestSpot();
  if (S.room < STOP || gen >= MAX_GEN) { done = true; return; }
  gen++;
  const targets = dla(S);                       // walkers read the OLD drawing first
  if (targets.length < 4) return;
  let starSize = Math.min(60, S.room * 0.25);
  if (starSize >= 16) starSize = Math.min(95, S.room * 0.42);   // shard stars: bigger, rays still stop short of old lines
  const toEdge = Math.min(S.x - MARGIN, W - MARGIN - S.x, S.y - MARGIN, H - MARGIN - S.y);
  starSize = Math.min(starSize, toEdge / 2.1);                     // longest ray stays on the page
  S.star = sparkle(S.x, S.y, starSize);
  const tree = colonize(S, targets);
  starburst(tree, S).forEach(remember);
}

// 1. the sampled point with the most room around it
function emptiestSpot() {
  let best = { x: W / 2, y: H / 2, room: 0 };
  for (let i = 0; i < 500; i++) {
    const x = random(MARGIN, W - MARGIN), y = random(MARGIN, H - MARGIN);
    const edge = Math.min(x - MARGIN, W - MARGIN - x, y - MARGIN, H - MARGIN - y);
    const room = Math.min(memory.dist(x, y, 250), edge * 6 + 30);   // the paper edge barely counts as crowded, so bursts reach the edges
    if (room > best.room) best = { x, y, room };
  }
  return best;
}

// 2. random walkers freeze where they first touch the drawing
function dla(S) {
  const found = [];
  const count = floor(map(S.room, STOP, 250, 30, 100, true));
  for (let w = 0; w < count * 4 && found.length < count; w++) {
    const a = random(TWO_PI);
    let x = S.x + cos(a) * S.room * 0.6, y = S.y + sin(a) * S.room * 0.6;
    for (let step = 0; step < 2000; step++) {
      const d = memory.dist(x, y, 40);
      if (d < GAP + 2) { found.push({ x, y }); break; }   // touched the drawing
      const g = random(TWO_PI), len = Math.max(1, d - GAP);
      x += cos(g) * len;
      y += sin(g) * len;
      if (!inside(x, y) || dist(x, y, S.x, S.y) > S.room * 1.8) break;
    }
  }
  return found;
}

// 3. one spike per direction the walkers landed in, steered toward them
function colonize(S, targets) {
  const step = map(S.room, STOP, 250, 6, 12, true);
  const nodes = [{ x: S.x, y: S.y, dx: 0, dy: 0, parent: -1 }];

  // group landing points by angle around S; each group starts a spike
  const byAngle = targets
    .map(t => ({ ...t, a: atan2(t.y - S.y, t.x - S.x) }))
    .sort((p, q) => p.a - q.a);
  let group = [];
  const groups = [];
  byAngle.forEach((t, i) => {
    // a wider gap between landing directions = fewer, bolder spikes
    if (i > 0 && t.a - byAngle[i - 1].a > 0.35) { groups.push(group); group = []; }
    group.push(t);
  });
  groups.push(group);
  for (const g of groups) {
    if (g.length < 2) continue;
    let dx = 0, dy = 0;
    for (const t of g) { dx += cos(t.a); dy += sin(t.a); }
    const m = Math.hypot(dx, dy) || 1;
    // walk outward from the center until we've crossed the star's outline
    let r = 1, crossed = false, clear = false;
    for (; r < S.star * 2; r++) {
      const d = memory.dist(S.x + (dx / m) * r, S.y + (dy / m) * r, GAP + 2);
      if (d < GAP) crossed = true;
      else if (crossed && d >= GAP + 1) { clear = true; break; }
    }
    if (!clear) continue;                         // that direction runs along a ray: skip it
    const x = S.x + (dx / m) * (r + step), y = S.y + (dy / m) * (r + step);
    nodes.push({ x, y, dx: dx / m, dy: dy / m, parent: 0 });
  }

  const open = targets.map(t => ({ ...t, on: true }));
  for (let it = 0; it < 300; it++) {
    const pull = new Map();
    for (const t of open) {
      if (!t.on) continue;
      let bi = -1, bd = Infinity;
      for (let i = 1; i < nodes.length; i++) {
        const d = dist(nodes[i].x, nodes[i].y, t.x, t.y);
        if (d < bd) { bd = d; bi = i; }
      }
      if (bi < 0) break;
      if (bd < step * 2.5) { t.on = false; continue; }   // reached it
      const v = pull.get(bi) || { x: 0, y: 0 };
      v.x += (t.x - nodes[bi].x) / bd;
      v.y += (t.y - nodes[bi].y) / bd;
      pull.set(bi, v);
    }
    let grew = false;
    for (const [i, v] of pull) {
      const n = nodes[i];
      const m = Math.hypot(v.x, v.y) || 1;
      let dx = v.x / m + n.dx * 2, dy = v.y / m + n.dy * 2;      // momentum: long sweeping curves
      const dm = Math.hypot(dx, dy) || 1;
      dx /= dm; dy /= dm;
      const x = n.x + dx * step, y = n.y + dy * step;
      if (!inside(x, y) || memory.dist(x, y, GAP) < GAP) continue;
      if (nodes.some(q => dist(q.x, q.y, x, y) < step * 0.5)) continue;
      nodes.push({ x, y, dx, dy, parent: i });
      grew = true;
    }
    if (!grew) break;
  }
  return nodes;
}

// 4 + 5. turn the tree into flying spikes made of twisting strands
function starburst(nodes, S) {
  const kids = nodes.map(() => []);
  nodes.forEach((n, i) => { if (i > 0) kids[n.parent].push(i); });
  const size = nodes.map(() => 1);
  for (let i = nodes.length - 1; i > 0; i--) size[nodes[i].parent] += size[i];

  const out = [];
  const queue = kids[0].map(k => [0, k]);
  const scale = pow(S.room / 140, 1.4);   // big empty spaces -> much wider ribbons
  while (queue.length) {
    const [from, first] = queue.shift();
    // follow the heaviest child so each spike is one long path
    const path = [nodes[from]];
    let cur = first;
    while (true) {
      path.push(nodes[cur]);
      const ks = kids[cur].sort((a, b) => size[b] - size[a]);
      if (!ks.length) break;
      // side branches are dropped: only the main spikes are drawn
      cur = ks[0];
    }
    if (from === 0) path.shift();                 // spokes start at the ring, not the star's center
    if (path.length < 3) continue;

    const pts = flyUntilHit(chaikin(path.map(n => [n.x, n.y])));
    if (pathLength(pts) < 30) continue;            // no tiny scraps
    const fromHub = from === 0;
    // every spike is a ribbon: at least 4 px wide and 3 strands, so small
    // bursts get little braided ribbons instead of single lines
    const width = Math.max(4, constrain(sqrt(size[first]) * (fromHub ? 2.2 : 1.2), 1.5, 26) * scale);
    const count = constrain(round(width / 2.2), 3, 9);
    // thin ribbons twist more often, so they read as braids
    const twist = width < 8 ? random(50, 80) : pathLength(pts) * random(0.35, 0.9);
    out.push(...ribbon(pts, width, count, twist));
  }
  return out;
}

// keep flying, still curving the way it was turning, until it nearly touches an older line
function flyUntilHit(pts) {
  const n = pts.length;
  const a = pts[max(0, n - 9)], b = pts[max(0, n - 5)], c = pts[n - 1];
  let ang = atan2(c[1] - b[1], c[0] - b[0]);
  let turn = ang - atan2(b[1] - a[1], b[0] - a[0]);
  turn = atan2(sin(turn), cos(turn)) / 4;                      // per-step turn rate
  turn = constrain(turn + random(-0.012, 0.012), -0.03, 0.03);
  const out = pts.slice();
  let [x, y] = c;
  for (let i = 0; i < 300; i++) {
    ang += turn;
    x += cos(ang) * 3;
    y += sin(ang) * 3;
    if (!inside(x, y) || memory.dist(x, y, GAP + 3) < GAP + 3) break;
    out.push([x, y]);
  }
  return out;
}

// a twisting bundle of `count` strands, pinched at the start, needle at the tip.
// The twist is a triangle wave, so the ribbon folds into sharp diamonds, and
// thorns stick out of its edges like a rose stem.
function ribbon(pts, width, count, twist, smooth = false) {
  const phase = random(TWO_PI);
  // zig-zag version of cos for sharp folds (or plain cos for the smooth opening ribbon)
  const tri = smooth ? (v) => cos(v) : (v) => (2 / PI) * Math.asin(sin(v));
  const strands = [];
  const edge = [];                                    // half-width of the ribbon at each point
  for (let k = 0; k < count; k++) {
    const u = count === 1 ? 0 : -1 + (2 * k) / (count - 1);
    const out = [];
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) s += dist(pts[i][0], pts[i][1], pts[i - 1][0], pts[i - 1][1]);
      const t = i / (pts.length - 1);
      const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)];
      const len = dist(a[0], a[1], b[0], b[1]) || 1;
      const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      const taper = sin(HALF_PI * Math.min(1, t * 6)) * Math.pow(1 - t, 0.9);
      const room = Math.max(0, memory.dist(pts[i][0], pts[i][1], 30) - 2);
      const w = Math.min(width * taper, room);   // the bundle narrows near old lines
      const fold = tri(phase + (s / twist) * TWO_PI);
      out.push([pts[i][0] + nx * w * u * fold, pts[i][1] + ny * w * u * fold]);
      if (k === 0) edge.push(abs(w * fold));
    }
    strands.push(out);
  }
  return smooth ? strands : strands.concat(thorns(pts, edge));
}

// thorns along a path: little hooked spikes on alternating sides, leaning toward the tip
function thorns(pts, edge) {
  const out = [];
  let next = random(15, 30), s = 0, side = random([-1, 1]);
  for (let i = 1; i < pts.length - 1; i++) {
    s += dist(pts[i][0], pts[i][1], pts[i - 1][0], pts[i - 1][1]);
    if (s < next) continue;
    next = s + random(16, 30);
    const t = i / (pts.length - 1);
    if (t < 0.12 || t > 0.85) continue;
    const a = pts[i - 1], b = pts[i + 1];
    const len = dist(a[0], a[1], b[0], b[1]) || 1;
    const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len;   // along the path
    const nx = -ty * side, ny = tx * side;                        // out to this side
    const L = Math.min(12, 4 + edge[i] * 0.6);                    // thorn length
    const bx = pts[i][0] + nx * (edge[i] + 0.5), by = pts[i][1] + ny * (edge[i] + 0.5);
    const tip = [bx + nx * L + tx * L * 0.7, by + ny * L + ty * L * 0.7];
    side = -side;
    if (!inside(tip[0], tip[1]) || memory.dist(tip[0], tip[1], 4) < 3) continue;   // never stab old lines
    out.push([[bx - tx * L * 0.35, by - ty * L * 0.35], tip, [bx + tx * L * 0.2, by + ty * L * 0.2]]);
  }
  return out;
}

// barbed wire: two wires twisted tightly together, with a barb (a small X) every so often
function barbedWire(pts) {
  const p = resample(pts, 2);
  const wires = [[], []];
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    if (i > 0) s += dist(p[i][0], p[i][1], p[i - 1][0], p[i - 1][1]);
    const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)];
    const len = dist(a[0], a[1], b[0], b[1]) || 1;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    const off = 5 * cos((s / 34) * TWO_PI);
    wires[0].push([p[i][0] + nx * off, p[i][1] + ny * off]);
    wires[1].push([p[i][0] - nx * off, p[i][1] - ny * off]);
  }
  const out = wires;
  s = 0;
  let next = 40;
  for (let i = 1; i < p.length - 1; i++) {
    s += dist(p[i][0], p[i][1], p[i - 1][0], p[i - 1][1]);
    if (s < next) continue;
    next = s + random(45, 60);
    const tx = p[i + 1][0] - p[i - 1][0], ty = p[i + 1][1] - p[i - 1][1];
    const ang = atan2(ty, tx);
    for (const da of [1.0, -1.0]) {                 // two spikes crossing = the barb
      const c = cos(ang + da), d = sin(ang + da), L = random(13, 17);
      out.push([[p[i][0] - c * L, p[i][1] - d * L], [p[i][0] + c * L, p[i][1] + d * L]]);
    }
  }
  return out;
}

// points every `step` px along a polyline
function resample(pts, step) {
  const out = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const L = dist(ax, ay, bx, by);
    let t = step - carry;
    while (t <= L) { out.push([ax + (bx - ax) * t / L, ay + (by - ay) * t / L]); t += step; }
    carry = L - (t - step);
  }
  return out;
}

// Sharp stars, built from their tips. Neighbouring tips are joined by a curve
// pulled hard toward the center, so the rays come out thin and sharp.
//   small stars: a gothic cross: long bottom ray, shorter top and sides
//   bigger stars: jagged shards: 8 rays of uneven length, slightly crooked,
//                 with a smaller shard inside
function sparkle(x, y, size) {
  const tips = [];
  let pull;
  if (size < 22) {
    const tilt = random(-0.12, 0.12);
    const arms = [0.8, 0.5, 1.4, 0.5];                 // top, right, bottom, left
    arms.forEach((r, i) => tips.push({ a: tilt - HALF_PI + i * HALF_PI, r: r * size }));
    pull = 0.16;
  } else {
    const needle = size >= 38;
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0;
      const r = long ? random(0.8, needle ? 2.1 : 1.3) : random(0.3, 0.75);
      tips.push({ a: -HALF_PI + (i * TWO_PI) / 8 + random(-0.14, 0.14), r: r * size });
    }
    pull = 0.14;
  }
  const n = tips.length;
  const outline = (scale) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const A = tips[i], B = tips[(i + 1) % n];
      const ax = x + cos(A.a) * A.r * scale, ay = y + sin(A.a) * A.r * scale;
      const bx = x + cos(B.a) * B.r * scale, by = y + sin(B.a) * B.r * scale;
      const h1x = x + cos(A.a) * A.r * scale * pull, h1y = y + sin(A.a) * A.r * scale * pull;
      const h2x = x + cos(B.a) * B.r * scale * pull, h2y = y + sin(B.a) * B.r * scale * pull;
      for (let t = 0; t < 1; t += 0.04) {
        pts.push([bezierPoint(ax, h1x, h2x, bx, t), bezierPoint(ay, h1y, h2y, by, t)]);
      }
    }
    pts.push(pts[0]);
    return pts;
  };
  remember(outline(1));
  if (n === 8) remember(outline(0.45));             // a smaller shard inside
  return Math.max(...tips.map(t => t.r));
}

function pathLength(p) {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += dist(p[i][0], p[i][1], p[i - 1][0], p[i - 1][1]);
  return L;
}

// Chaikin smoothing, endpoints kept
function chaikin(p) {
  for (let it = 0; it < 3; it++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      q.push([p[i][0] * 0.75 + p[i + 1][0] * 0.25, p[i][1] * 0.75 + p[i + 1][1] * 0.25]);
      q.push([p[i][0] * 0.25 + p[i + 1][0] * 0.75, p[i][1] * 0.25 + p[i + 1][1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

// ---------------------------------------------------------------- SVG + keys
// Self-contained SVG export (no library needed), like the shell sketch:
// write the stored polylines straight into SVG text and save it with p5's
// saveStrings(). Plotter-safe: an 8.5 x 11 in page, black strokes only,
// no fills, no background rectangle, no transparency.
function exportSVG() {
  const f = v => v.toFixed(2);
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="8.5in" height="11in" viewBox="0 0 ${W} ${H}">`);
  out.push(`<g fill="none" stroke="#000" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">`);
  for (const pts of lines) {
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])} ${f(pts[i][1])}`;
    out.push(`<path d="${d}"/>`);
  }
  out.push('</g>');
  out.push('</svg>');
  saveStrings(out, 'starbursts_' + seedVal, 'svg');
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === ' ') paused = !paused;
}