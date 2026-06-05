// ─── SHIP SPRITE ─────────────────────────────────────────────────────────────
const SW = 12, SH = 30;
// prettier-ignore
const SPRITE = [
  '000011110000',
  '000111111000',
  '001111111100',
  '001111111100',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '111111111111',
  '011111111110',
  '111111111111',
  '011111111110',
  '011111111110',
  '011111111110',
  '011111111110',
  '001111111100',
  '001111111100',
  '001111111100',
];

// ─── IMAGES ──────────────────────────────────────────────────────────────────
const shipImg = new Image();
let shipImgReady = false;
shipImg.onload  = () => { shipImgReady = true; };
shipImg.onerror = () => { shipImgReady = false; };
shipImg.src = 'starship.png';

const rocketmanImg = new Image();
let rocketmanImgReady = false;
rocketmanImg.onload  = () => { rocketmanImgReady = true; };
rocketmanImg.onerror = () => { rocketmanImgReady = false; };
rocketmanImg.src = 'rocketman.png';

const earthImg = new Image();
let earthImgReady = false;
earthImg.onload  = () => { earthImgReady = true; };
earthImg.onerror = () => { earthImgReady = false; };
earthImg.src = 'earth.png';

const moonImg = new Image();
let moonImgReady = false;
moonImg.onload  = () => { moonImgReady = true; };
moonImg.onerror = () => { moonImgReady = false; };
moonImg.src = 'moon.png';

// ─── PARTICLES ───────────────────────────────────────────────────────────────
let particles = [];

function spawnThrust(wx, wy, ang) {
  const rad = ang * Math.PI / 180;
  const dx = Math.sin(rad), dy = Math.cos(rad);
  const dist = SH / 2 + 2;
  for (let i = 0; i < 3; i++) {
    const sp = 1.2 + Math.random() * 1.2;
    const sc = (Math.random() - 0.5) * 0.6;
    particles.push({
      x: wx + dx * dist + sc, y: wy + dy * dist + sc,
      vx: dx * sp + sc, vy: dy * sp + (Math.random() - 0.5) * 0.4,
      life: 14 + Math.random() * 10, maxLife: 24,
      cols: [C.flame0, C.flame1, C.flame2],
    });
  }
}

function spawnExplosion(wx, wy) {
  for (let i = 0; i < 50; i++) {
    const a = Math.random() * Math.PI * 2, sp = Math.random() * 2.5 + 0.3;
    particles.push({
      x: wx, y: wy, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp,
      life: 35 + Math.random()*35, maxLife: 70,
      cols: [C.flame0, C.flame1, C.flame2, C.white],
    });
  }
}

function spawnLand(wx, wy) {
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + (Math.random() - 0.5) * 1.4;
    particles.push({
      x: wx + (Math.random()-0.5)*6, y: wy,
      vx: Math.cos(a)*(Math.random()*1.2), vy: Math.sin(a)*(Math.random()*1.5) - 0.3,
      life: 20 + Math.random()*15, maxLife: 35,
      cols: [C.white, C.hud],
    });
  }
}

function tickParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += SURFACE_DEFS[surface].gravity * 0.25;
    if (--p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    const px = p.x - cam.x;
    if (px < 0 || px >= W) continue;
    g.globalAlpha = p.life / p.maxLife;
    g.fillStyle   = p.cols[~~(Math.random() * p.cols.length)];
    g.fillRect(~~px, ~~p.y, 1, 1);
  }
  g.globalAlpha = 1;
}

// ─── SATELLITES ──────────────────────────────────────────────────────────────
let satellites = [], nextSatSpawn = 1800;

function spawnSatellite() {
  const wave    = Math.random() > 0.5;
  const bandTop = SKY_TOP + 4;
  const bandBot = ~~(H * 0.20);
  const baseY   = bandTop + Math.random() * Math.max(0, bandBot - bandTop);
  const slow    = Math.random() > 0.55;
  satellites.push({
    x: W + 18, baseY, y: baseY,
    vx: slow ? -(0.15 + Math.random() * 0.2) : -(0.35 + Math.random() * 0.35),
    wave,
    waveAmp:  wave ? 2 + Math.random() * 4 : 0,
    waveFreq: wave ? 0.04 + Math.random() * 0.04 : 0,
    t: 0,
  });
  nextSatSpawn = gameTimer + 240 + ~~(Math.random() * 280);
}

function tickSatellites() {
  if (gameTimer >= nextSatSpawn) spawnSatellite();
  for (let i = satellites.length - 1; i >= 0; i--) {
    const s = satellites[i];
    s.x += s.vx; s.t++;
    s.y = s.baseY + s.waveAmp * Math.sin(s.t * s.waveFreq);
    if (s.x < -26) { satellites.splice(i, 1); continue; }
    if (!ship.onPad) {
      const sx = ship.x - cam.x;
      if (Math.abs(sx - s.x) < 8 && Math.abs(ship.y - s.y) < 5) crash('SATELLITE');
    }
  }
}

function drawSatellites() {
  for (const s of satellites) {
    const x = ~~s.x, y = ~~s.y;
    rect(x - 8, y, 5, 1, '#3355aa');
    rect(x + 3, y, 5, 1, '#3355aa');
    rect(x - 2, y - 1, 4, 3, '#8888aa');
    rect(x - 2, y - 1, 4, 1, '#ccccee');
    rect(x,     y - 3, 1, 2, '#aaaacc');
  }
}

// ─── UFO + GLITCH ────────────────────────────────────────────────────────────
let ufo = null, nextUfoSpawn = 1800, glitchTimer = 0;

function spawnUFO() {
  ufo = {
    x: W + 22,
    y: SKY_TOP + 8 + Math.random() * (H * 0.25),
    vx: -(0.5 + Math.random() * 0.5),
    vy: (Math.random() - 0.5) * 0.08,
    triggered: false,
    phase: 'flying',   // 'flying' | 'targeting' | 'beaming' | 'leaving'
    targetCow: null,
    targetWorldX: 0,
    beamTimer: 0,
  };
}

function tickUFO() {
  if (!ufo) {
    if (gameTimer >= nextUfoSpawn) spawnUFO();
    return;
  }

  if (ufo.phase === 'flying') {
    ufo.x += ufo.vx;
    ufo.y = Math.max(SKY_TOP + 5, Math.min(H * 0.4, ufo.y + ufo.vy));

    if (!ufo.triggered && ufo.x < W + 5) {
      ufo.triggered = true;
      glitchTimer = 15 + ~~(Math.random() * 15);
      // 55% chance to target a cow on Earth
      if (surface === 'earth' && Math.random() < 0.55) {
        const cows = landscape.filter(f =>
          f.type === 'cow' && !f.beamed &&
          (f.x - cam.x) > 20 && (f.x - cam.x) < W - 20
        );
        if (cows.length) {
          const cow = cows[~~(Math.random() * cows.length)];
          ufo.phase = 'targeting';
          ufo.targetCow = cow;
          ufo.targetWorldX = cow.x;
          cow.targeted = true;
        }
      }
    }

    if (ufo.x < -30) {
      ufo = null;
      nextUfoSpawn = gameTimer + 1500 + ~~(Math.random() * 1500);
    }

  } else if (ufo.phase === 'targeting') {
    const tx = ufo.targetWorldX - cam.x;
    // steer toward cow horizontally
    const dx = tx - ufo.x;
    ufo.vx += dx * 0.012;
    ufo.vx = Math.max(-1.8, Math.min(0.4, ufo.vx));
    ufo.x += ufo.vx;
    // descend to hover height
    const hoverY = GROUND_Y - 38;
    ufo.y += (hoverY - ufo.y) * 0.04;

    if (Math.abs(dx) < 5 && Math.abs(ufo.y - hoverY) < 3) {
      ufo.phase = 'beaming';
      ufo.beamTimer = 0;
      glitchTimer = 12;
    }

  } else if (ufo.phase === 'beaming') {
    // lock horizontally to cow's screen position as camera scrolls
    const tx = ufo.targetWorldX - cam.x;
    ufo.x += (tx - ufo.x) * 0.18;
    ufo.beamTimer++;

    // start lifting cow after short delay
    if (ufo.beamTimer > 18) {
      ufo.targetCow.beamLift = Math.min(36, (ufo.targetCow.beamLift || 0) + 0.35);
    }

    // periodic glitch during beam
    if (ufo.beamTimer % 40 === 0) glitchTimer = 8;

    if ((ufo.targetCow.beamLift || 0) >= 36) {
      ufo.targetCow.targeted = false;
      const idx = landscape.indexOf(ufo.targetCow);
      if (idx !== -1) landscape.splice(idx, 1);
      ufo.phase = 'leaving';
      glitchTimer = 25;
    }

  } else if (ufo.phase === 'leaving') {
    ufo.vx -= 0.06;
    ufo.x += ufo.vx;
    ufo.y += (SKY_TOP + 8 - ufo.y) * 0.03;
    if (ufo.x < -40) {
      ufo = null;
      nextUfoSpawn = gameTimer + 1800 + ~~(Math.random() * 1200);
    }
  }
}

function drawUFO() {
  if (!ufo) return;
  const x = ~~ufo.x, y = ~~ufo.y;

  // tractor beam
  if ((ufo.phase === 'beaming' || ufo.phase === 'targeting') && ufo.targetCow) {
    const tx = ~~(ufo.targetWorldX - cam.x);
    const cowY = GROUND_Y - (ufo.targetCow.beamLift || 0) - 6;
    const beamH = cowY - (y + 3);
    if (beamH > 0) {
      // cone
      g.globalAlpha = 0.18 + 0.1 * Math.sin(Date.now() * 0.012);
      g.fillStyle = '#aaffff';
      g.beginPath();
      g.moveTo(x - 3, y + 3);
      g.lineTo(x + 3, y + 3);
      g.lineTo(tx + 6, ~~cowY);
      g.lineTo(tx - 6, ~~cowY);
      g.closePath();
      g.fill();
      // animated scanlines inside beam
      const t = Date.now();
      g.globalAlpha = 0.35;
      g.fillStyle = '#ccffff';
      for (let by = (y + 3) + ((~~(t / 60)) % 4); by < cowY; by += 4) {
        const prog = (by - y - 3) / beamH;
        const bw = 6 + prog * 10;
        g.fillRect(~~(tx - bw / 2), ~~by, ~~bw, 1);
      }
      g.globalAlpha = 1;
    }
  }

  // UFO body
  rect(x - 8, y,     16, 3, '#9999bb');
  rect(x - 8, y,     16, 1, '#ccccee');
  rect(x - 4, y - 4, 8,  4, '#6688cc');
  rect(x - 4, y - 4, 8,  1, '#99aaff');
  rect(x - 9, y + 3, 18, 1, '#333355');
  const t = Date.now();
  g.fillStyle = (~~(t / 180)) % 2 ? '#ffff44' : '#ff4400';
  g.fillRect(x - 4, y + 2, 2, 1);
  g.fillStyle = (~~(t / 240)) % 2 ? '#44ffff' : '#ff44ff';
  g.fillRect(x + 2, y + 2, 2, 1);
}

function drawGlitch() {
  if (glitchTimer <= 0) return;
  glitchTimer--;
  for (let i = 0; i < 7; i++) {
    const sy = ~~(Math.random() * canvas.height);
    const sh = 2 + ~~(Math.random() * canvas.height * 0.04);
    const dx = (Math.random() - 0.5) * canvas.width * 0.07;
    ctx.drawImage(buf, 0, sy, canvas.width, sh, dx, sy, canvas.width, sh);
  }
  ctx.globalAlpha = 0.22;
  for (let y = 0; y < canvas.height; y += 3) {
    if (Math.random() > 0.72) {
      ctx.fillStyle = Math.random() > 0.5 ? '#00ff44' : '#ff2200';
      ctx.fillRect(0, y, canvas.width * (0.2 + Math.random() * 0.6), 2);
    }
  }
  ctx.globalAlpha = 1;
}

// ─── ROCKETMAN / TESLA ROADSTER ──────────────────────────────────────────────
// Cycles through 4 movement patterns, never causes collision
let tesla = null, nextTeslaSpawn = 5400, teslaPhase = 0;

function spawnTesla() {
  const phase = teslaPhase % 4;
  const speed = 0.3 + Math.random() * 0.2;
  const midY  = H * (0.25 + Math.random() * 0.3);
  switch (phase) {
    case 0: // right to left, normal
      tesla = { x: W + 24, y: midY, vx: -speed, vy: 0, ang: 0, backwards: false, spin: false };
      break;
    case 1: // left to right, normal
      tesla = { x: -24, y: midY, vx: speed, vy: 0, ang: 0, backwards: false, spin: false };
      break;
    case 2: // left to right, facing backwards
      tesla = { x: -24, y: midY, vx: speed, vy: 0, ang: 0, backwards: true, spin: false };
      break;
    case 3: // right to left, diagonal descent, slow clockwise spin
      tesla = { x: W + 24, y: H * 0.1, vx: -speed, vy: 0.12, ang: 0, backwards: false, spin: true };
      break;
  }
  teslaPhase++;
}

function tickTesla() {
  if (!tesla) {
    if (gameTimer >= nextTeslaSpawn) spawnTesla();
    return;
  }
  tesla.x += tesla.vx;
  tesla.y  = Math.max(SKY_TOP + 8, Math.min(H * 0.8, tesla.y + tesla.vy));
  if (tesla.spin) tesla.ang += 1.2;
  if (tesla.x < -40 || tesla.x > W + 40) {
    tesla = null;
    nextTeslaSpawn = gameTimer + 480 + ~~(Math.random() * 240);
  }
}

function drawTesla() {
  if (!tesla) return;
  g.save();
  g.translate(~~tesla.x, ~~tesla.y);
  if (tesla.spin) g.rotate(tesla.ang * Math.PI / 180);
  // flip logic: backwards flag inverts the natural direction
  const naturallyLeft = tesla.vx < 0;
  const shouldFlip = tesla.backwards ? !naturallyLeft : naturallyLeft;
  if (shouldFlip) g.scale(-1, 1);
  if (rocketmanImgReady) {
    const ih = 14;
    const iw = ~~(rocketmanImg.naturalWidth * ih / rocketmanImg.naturalHeight);
    g.drawImage(rocketmanImg, ~~(-iw / 2), ~~(-ih / 2), iw, ih);
  } else {
    g.fillStyle = '#8b0000'; g.fillRect(-11, 1, 22, 6);
    g.fillStyle = '#e8e8e8'; g.fillRect(-2, -7, 5, 4);
    g.fillStyle = '#5588cc'; g.fillRect(-1, -6, 3, 2);
  }
  g.restore();
}

// ─── TITLE SHIP ──────────────────────────────────────────────────────────────
let tShip = { x: W * 0.75, y: H * 0.4, vx: 0.3, vy: -0.15, ang: 20 };
let tParticles = [];

function spawnTitleThrust() {
  const rad = tShip.ang * Math.PI / 180;
  const dx = Math.sin(rad), dy = Math.cos(rad);
  const dist = SH / 2 + 2;
  for (let i = 0; i < 2; i++) {
    const sp = 0.9 + Math.random() * 1.0;
    const sc = (Math.random() - 0.5) * 0.5;
    tParticles.push({
      x: tShip.x + dx * dist + sc, y: tShip.y + dy * dist + sc,
      vx: dx * sp + sc, vy: dy * sp + (Math.random() - 0.5) * 0.4,
      life: 12 + Math.random() * 8, maxLife: 20,
      cols: [C.flame0, C.flame1, C.flame2],
    });
  }
}

function tickTitleShip() {
  if (keys['ArrowLeft']  || keys['KeyA']) tShip.ang -= ROTATE_SPD;
  if (keys['ArrowRight'] || keys['KeyD']) tShip.ang += ROTATE_SPD;
  const thrusting = keys['ArrowUp'] || keys['KeyW'];
  tShip.thrusting = thrusting;
  if (thrusting) {
    const rad = tShip.ang * Math.PI / 180;
    tShip.vx += Math.sin(rad) * THRUST;
    tShip.vy -= Math.cos(rad) * THRUST;
    spawnTitleThrust();
  }
  // gentle idle drift when not thrusting
  if (!thrusting) {
    tShip.vx += (Math.random() - 0.5) * 0.004;
    tShip.vy += (Math.random() - 0.5) * 0.004;
  }
  tShip.vx *= 0.997; tShip.vy *= 0.997;
  tShip.x  += tShip.vx; tShip.y  += tShip.vy;
  if (tShip.x < -SW)    tShip.x = W + SW;
  if (tShip.x > W + SW) tShip.x = -SW;
  if (tShip.y < -SH)    tShip.y = H + SH;
  if (tShip.y > H + SH) tShip.y = -SH;
  for (let i = tParticles.length - 1; i >= 0; i--) {
    const p = tParticles[i];
    p.x += p.vx; p.y += p.vy;
    if (--p.life <= 0) tParticles.splice(i, 1);
  }
}

function drawTitleShip() {
  for (const p of tParticles) {
    g.globalAlpha = p.life / p.maxLife;
    g.fillStyle = p.cols[~~(Math.random() * p.cols.length)];
    g.fillRect(~~p.x, ~~p.y, 1, 1);
  }
  g.globalAlpha = 1;
  g.save();
  g.translate(~~tShip.x, ~~tShip.y);
  g.rotate(tShip.ang * Math.PI / 180);
  const ox = -(SW/2), oy = -(SH/2);
  if (shipImgReady) {
    const iw = ~~(shipImg.naturalWidth * SH / shipImg.naturalHeight);
    g.drawImage(shipImg, ~~(-iw/2), ~~(-SH/2), iw, SH);
  } else {
    SPRITE.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '0') continue;
        g.fillStyle = (rx + ry) % 2 === 0 ? C.ship : C.shipDk;
        g.fillRect(ox + rx, oy + ry, 1, 1);
      }
    });
  }
  if (tShip.thrusting) { g.fillStyle = C.flame0 + 'aa'; g.fillRect(ox + 3, oy + SH - 3, 6, 4); }
  g.restore();
}
