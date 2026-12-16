let grass = [];
let stars = [];
let shootingStars = [];

const loopDuration = 900;  // 15 seconds at 60fps
const grassDuration = 60;  
let t = 0; // Our custom frame counter for seamless control

function setup() {
  randomSeed(4); 
  createCanvas(640, 640);

  // Grass blades
  for (let i = 0; i < 1600; i++) {
    grass.push({ x: random(width), h: random(1, 20), phase: random(TWO_PI) });
  }

  // Background stars
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: random(width),
      y: random(0, 380),
      size: random(1, 3),
      phase: random(TWO_PI),
      twinkleSpeed: random(1, 3)
    });
  }

  // Shooting stars
  const divisors = [900, 450, 300, 225];
  for (let i = 0; i < 6; i++) {
    shootingStars.push({
      period: random(divisors),
      offset: floor(random(loopDuration)),
      startY: random(40, 200),
      dropAmount: random(450, 600),
      travelLen: random(1100, 800),
      shootFrac: 0.8 
    });
  }
}

function draw() {
  background(10, 15, 40);
  
  // We use "t" instead of "frameCount" everywhere
  let gt = (t % grassDuration) / grassDuration;

  // 1. SKY
  noStroke();
  for (let s of stars) {
    let tw = 0.5 + 0.5 * sin(gt * TWO_PI * s.twinkleSpeed + s.phase);
    fill(255, 255, 255, 120 + tw * 135);
    circle(s.x, s.y, s.size);
  }

  for (let ss of shootingStars) {
    let localFrame = (t + ss.offset) % ss.period;
    let frac = localFrame / ss.period;
    if (frac < ss.shootFrac) {
      drawShootingStar(ss, frac / ss.shootFrac);
    }
  }

  // 2. LAND
  noStroke();
  fill(20, 30, 20);
  rect(0, 400, width, 40);
  drawGrass();

  // 3. LAKE
  drawLake(gt);

  // Increment our custom counter
  t += min(deltaTime, 100) * 60 / 1000; // 60 steps per second at any frame rate
}

// The grass repeats every 60 steps, so each of those pictures is drawn once and then reused
let grassFrames = [];
function drawGrass() {
  let f = floor(t) % grassDuration;
  if (!grassFrames[f]) {
    let g = createGraphics(width, 40);
    g.stroke(25, 40, 25);
    g.strokeWeight(2);
    for (let blade of grass) {
      let wind = sin(f / grassDuration * TWO_PI + blade.phase) * 2;
      g.line(blade.x, 30, blade.x + wind, 30 - blade.h);
    }
    grassFrames[f] = g;
  }
  image(grassFrames[f], 0, 370);
}

function drawLake(gt) {
  let lakeTop = 440;
  noStroke();
  fill(10, 20, 45);
  rect(0, lakeTop, width, height - lakeTop);

  push();
  for (let s of stars) {
    let mirroredY = map(s.y, 0, 400, height, lakeTop + 10);
    let shimmer = sin(t * 0.1 + s.y) * 2; // used t
    let reflectedX = s.x + shimmer;
    let tw = 0.5 + 0.5 * sin(gt * TWO_PI * s.twinkleSpeed + s.phase);
    noStroke();
    fill(180, 200, 255, 40 + tw * 60);
    circle(reflectedX, mirroredY, s.size * 3 * (0.4 + tw * 0.2)); 
    fill(255, 255, 255, 100 + tw * 155);
    circle(reflectedX, mirroredY, s.size * 0.8);
  }
  pop();

  let progress = (t % 120) / 120; // used t
  let ripplePoints = [
    { x: 100, y: 500, sz: 1.2 }, { x: 320, y: 550, sz: 1.8 },
    { x: 540, y: 480, sz: 1.4 }, { x: 450, y: 600, sz: 1.0 }
  ];
  for (let pt of ripplePoints) {
    drawRealisticRipple(pt.x, pt.y, pt.sz, progress);
  }

  for (let ss of shootingStars) {
    let localFrame = (t + ss.offset) % ss.period; // used t
    let frac = localFrame / ss.period;
    if (frac < ss.shootFrac) {
      let fracShoot = frac / ss.shootFrac;
      if (bezierPoint(ss.startY, ss.startY - 100, ss.startY - 100, ss.dropAmount, fracShoot) < 410) {
        drawStarReflection(ss, fracShoot);
      }
    }
  }
}

function drawRealisticRipple(x, y, scaleMult, progress) {
  push();
  translate(x, y);
  noFill();
  for (let i = 0; i <= 4; i++) {
    let s = lerp(20 * i ** 2, 20 * (i + 1) ** 2, progress) * scaleMult;
    let alpha = map(s, 0, 400 * scaleMult, 80, 0);
    let weight = map(y, 440, 640, 0.5, 2);
    stroke(120, 160, 255, alpha);
    strokeWeight(weight);
    drawingContext.setLineDash([30, s / 5]);
    ellipse(0, 0, s, s * 0.15);
  }
  pop();
}

function drawStarReflection(ss, t_shoot) {
  let lakeTop = 440;
  let startX = width + 50;
  let endX = startX - ss.travelLen - 250;
  let ctrlX = (startX + endX) / 2;
  let ctrlY = ss.startY - 100;
  let wobbleX = sin(t * 0.3) * 3; // used t
  let wobbleRot = sin(t * 0.2) * 0.15; // used t
  let pulse = 0.85 + 0.15 * sin(t * 0.4); // used t

  push();
  for (let i = 0; i < 40; i++) {
    let tt = t_shoot - i * 0.015;
    if (tt < 0) break;
    let tx = bezierPoint(startX, ctrlX, ctrlX, endX, tt);
    let ty = bezierPoint(ss.startY, ctrlY, ctrlY, ss.dropAmount, tt);
    if (ty >= 410) continue;
    let mirroredTy = map(ty, 0, 400, height, lakeTop + 20);
    let squashedTy = lakeTop + (mirroredTy - lakeTop) * 0.55;
    stroke(200, 220, 255, map(i, 0, 39, 140, 0));
    strokeWeight(map(i, 0, 39, 4, 0.3));
    point(tx + wobbleX, squashedTy);
  }

  let headX = bezierPoint(startX, ctrlX, ctrlX, endX, t_shoot);
  let headY = bezierPoint(ss.startY, ctrlY, ctrlY, ss.dropAmount, t_shoot);
  let mirroredHeadY = map(headY, 0, 400, height, lakeTop + 20);
  let squashedHeadY = lakeTop + (mirroredHeadY - lakeTop) * 0.55;

  push();
  translate(headX + wobbleX, squashedHeadY);
  noStroke();
  fill(200, 220, 255, 60);
  circle(0, 0, 15 * pulse);
  scale(1, 0.55);
  fill(220, 235, 255, 190);
  drawStarCore(0, 0, 5 * pulse, 12 * pulse, 5, t * 0.15 + wobbleRot); // used t
  pop();
  pop();
}

function drawShootingStar(ss, t_shoot) {
  let startX = width + 50;
  let endX = startX - ss.travelLen - 250;
  let ctrlX = (startX + endX) / 2;
  let ctrlY = ss.startY - 100;
  let headX = bezierPoint(startX, ctrlX, ctrlX, endX, t_shoot);
  let headY = bezierPoint(ss.startY, ctrlY, ctrlY, ss.dropAmount, t_shoot);

  for (let i = 0; i < 40; i++) {
    let tt = t_shoot - i * 0.015;
    if (tt < 0) break;
    let tx = bezierPoint(startX, ctrlX, ctrlX, endX, tt);
    let ty = bezierPoint(ss.startY, ctrlY, ctrlY, ss.dropAmount, tt);
    stroke(255, 255, 255, map(i, 0, 39, 200, 0));
    strokeWeight(map(i, 0, 39, 5, 0.5));
    point(tx, ty);
  }
  noStroke();
  fill(255);
  drawStarCore(headX, headY, 5, 12, 5, t * 0.15); // used t
}

function drawStarCore(x, y, r1, r2, n, rot) {
  let angle = TWO_PI / n;
  let halfAngle = angle / 2.0;
  push();
  translate(x, y);
  rotate(rot);
  beginShape();
  for (let a = -HALF_PI; a < TWO_PI - HALF_PI; a += angle) {
    vertex(cos(a) * r2, sin(a) * r2);
    vertex(cos(a + halfAngle) * r1, sin(a + halfAngle) * r1);
  }
  endShape(CLOSE);
  pop();
}