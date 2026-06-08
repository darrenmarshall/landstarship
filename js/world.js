// ─── LAYOUT ──────────────────────────────────────────────────────────────────
const CNDL_W   = 18;
const BODY_W   = 10;
const CNDL_GAP = 6;
const PITCH    = CNDL_W + CNDL_GAP;
const NUM_CANDLES = 32;
const PAD_LEFT = 72;
const WORLD_W  = PAD_LEFT + NUM_CANDLES * PITCH;
const LAUNCH_X = 14;

const PRICE_MIN = 30;
const PRICE_MAX = 400;
const SKY_TOP   = 16;
const GROUND_Y  = H - 14;

function priceY(p) {
  return SKY_TOP + (1 - (p - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * (GROUND_Y - SKY_TOP);
}
function candleWorldX(i) { return PAD_LEFT + i * PITCH; }
function padY(i)  { const c = CANDLES[i]; return priceY(Math.max(c.open, c.close)); }
function padX1(i) { return candleWorldX(i) + (CNDL_W - BODY_W) / 2; }
function padX2(i) { return padX1(i) + BODY_W; }
function padCX(i) { return (padX1(i) + padX2(i)) / 2; }

// ─── CANDLE DATA ─────────────────────────────────────────────────────────────
function genCandles(n) {
  const out = [];
  let price = 160;
  for (let i = 0; i < n; i++) {
    const drift = (Math.random() - 0.46) * 16;
    const open  = price;
    const close = price + drift;
    const high  = Math.max(open, close) + Math.random() * 18 + 3;
    const low   = Math.min(open, close) - (Math.random() * 18 + 3);
    out.push({ open, high, low, close, bull: close >= open });
    if      (i === 5)  price = close * 1.40;
    else if (i === 10) price = close * 0.68;
    else if (i === 16) price = close * 1.25;
    else if (i === 22) price = close * 0.80;
    else if (i === 28) price = close * 1.30;
    else price = close + (Math.random() - 0.5) * 6;
    price = Math.max(55, Math.min(360, price));
  }
  return out;
}

async function fetchStockData(symbol = 'TSLA') {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const r = await fetch(`/api/stock?symbol=${symbol}`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!r.ok) throw new Error('bad response');
    const raw = await r.json();
    if (!Array.isArray(raw) || raw.length < 3) throw new Error('too few bars');
    const slice = raw.slice(-NUM_CANDLES);
    let rMin = Infinity, rMax = -Infinity;
    for (const c of slice) { rMin = Math.min(rMin, c.low); rMax = Math.max(rMax, c.high); }
    const lo = PRICE_MIN + 30, hi = PRICE_MAX - 30;
    const norm = v => lo + (v - rMin) / (rMax - rMin) * (hi - lo);
    return slice.map(c => ({
      open: norm(c.open), high: norm(c.high), low: norm(c.low), close: norm(c.close),
      bull: c.close >= c.open,
    }));
  } catch (_) {
    return null;
  }
}

let CANDLES    = genCandles(NUM_CANDLES);
let dataSource = 'SIM';

// ─── STARS ───────────────────────────────────────────────────────────────────
const STARS = Array.from({length: 160}, () => ({
  wx:      Math.random(),
  y:       Math.random() * H,
  dim:     Math.random() > 0.65,
  phase:   Math.random() * Math.PI * 2,
  speed:   0.3 + Math.random() * 3.0,
  twinkle: Math.random() < 0.7,
}));

// ─── LANDSCAPE ───────────────────────────────────────────────────────────────
let landscape = [], mountainLayers = [];
let refuelTimer = 0;
const LTYPES_EARTH = ['gator','gator','palm','palm','cactus','barn','car','pump','cow','cow','flamingo','rock','sign'];
const LTYPES_MOON  = ['crater','crater','crater','moonrock','moonrock','greyalien','moonhabitat','crater','moonrock','greyalien'];
const LTYPES_MARS  = ['marsrock','marsrock','marsmound','marsrock','marsdune','greenalien','marshabitat','marspyramid','marsrock','greenalien','marshabitat'];

function genMountains() {
  const cols = surface === 'moon'
    ? ['#060606', '#0e0e0e']
    : surface === 'mars'
    ? ['#1e0802', '#2e1006']
    : ['#07071a', '#0b0b22'];
  mountainLayers = [
    { parallax: 0.18, color: cols[0] },
    { parallax: 0.32, color: cols[1] },
  ];
  for (const layer of mountainLayers) {
    layer.peaks = [];
    let wx = -80, h = 30 + Math.random() * 25;
    while (wx < WORLD_W + 80) {
      h = Math.max(14, Math.min(70, h + (Math.random() - 0.48) * 18));
      layer.peaks.push({ wx, h });
      wx += 10 + Math.random() * 16;
    }
  }
}

function genLandscape() {
  genMountains();
  landscape = [];

  const MIN_WATER = 4;
  const waterSlots = Array.from({length: MIN_WATER}, (_, i) => {
    const slotStart = 100 + i * ((WORLD_W - 120) / MIN_WATER);
    const slotEnd   = slotStart + (WORLD_W - 120) / MIN_WATER - 20;
    return slotStart + Math.random() * (slotEnd - slotStart);
  });

  let wx = 95;
  let nextWater = waterSlots.shift();

  while (wx < WORLD_W - 20) {
    if (nextWater !== undefined && wx >= nextWater) {
      const width = 35 + Math.random() * 60;
      landscape.push({ type: 'water', x: wx, width });
      if (Math.random() < 0.55)
        landscape.push({ type: 'fuelpad', x: wx + width * (0.25 + Math.random() * 0.5) });
      wx += width + 8;
      nextWater = waterSlots.shift();
      continue;
    }
    const roll = Math.random();
    if (roll < 0.10) {
      const width = 28 + Math.random() * 40;
      landscape.push({ type: 'water', x: wx, width });
      if (Math.random() < 0.4)
        landscape.push({ type: 'fuelpad', x: wx + width * (0.25 + Math.random() * 0.5) });
      wx += width + 6 + Math.random() * 10;
    } else if (roll < 0.16) {
      landscape.push({ type: 'fuelpad', x: wx });
      wx += 28 + Math.random() * 30;
    } else {
      const pool = surface === 'moon' ? LTYPES_MOON : surface === 'mars' ? LTYPES_MARS : LTYPES_EARTH;
      landscape.push({ type: pool[~~(Math.random() * pool.length)], x: wx, flip: Math.random() > 0.5 });
      wx += 18 + Math.random() * 36;
    }
  }

  // guarantee at least one cow on Earth
  if (surface === 'earth' && !landscape.some(f => f.type === 'cow')) {
    const insertX = 200 + Math.random() * (WORLD_W - 400);
    landscape.push({ type: 'cow', x: insertX, flip: Math.random() > 0.5 });
  }

  // guarantee at least one pyramid on Mars
  if (surface === 'mars' && !landscape.some(f => f.type === 'marspyramid')) {
    const insertX = 200 + Math.random() * (WORLD_W - 400);
    landscape.push({ type: 'marspyramid', x: insertX });
  }

  // guarantee exactly one railgun on Moon
  if (surface === 'moon') {
    const insertX = 250 + Math.random() * (WORLD_W - 450);
    landscape.push({ type: 'railgun', x: insertX });
  }

  // ~65% chance of a Bigfoot sighting on Earth (semi-rare easter egg)
  if (surface === 'earth' && Math.random() < 0.65) {
    const insertX = 120 + Math.random() * (WORLD_W - 240);
    landscape.push({ type: 'bigfoot', x: insertX, flip: Math.random() > 0.5 });
  }
}

// ─── DRAW: WORLD ─────────────────────────────────────────────────────────────
function drawSky() {
  if (surface === 'moon') {
    g.fillStyle = '#000000';
    g.fillRect(0, SKY_TOP, W, H - SKY_TOP);
    return;
  }
  for (let y = SKY_TOP; y < H; y++) {
    const t = (y - SKY_TOP) / (H - SKY_TOP);
    const rgb = surface === 'mars'
      ? `rgb(${~~(20 + t*18)},${~~(6 + t*8)},${~~(2 + t*3)})`
      : `rgb(${~~(t*6)},${~~(t*4)},${~~(2 + t*10)})`;
    g.fillStyle = rgb;
    g.fillRect(0, y, W, 1);
  }
}

function drawStars() {
  const t = Date.now() / 1000;
  for (const s of STARS) {
    const sx = ((s.wx * WORLD_W - cam.x * 0.15) % W + W) % W;
    let alpha = s.dim ? 0.4 : 1.0;
    if (s.twinkle) {
      const pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      alpha = s.dim ? 0.1 + 0.35 * pulse : 0.25 + 0.75 * pulse;
    }
    g.globalAlpha = alpha;
    g.fillStyle = C.star;
    g.fillRect(~~sx, ~~s.y, 1, 1);
  }
  g.globalAlpha = 1;
}

function drawEarth(cx, cy, r) {
  if (earthImgReady) {
    const d = r * 2;
    g.save();
    g.beginPath(); g.arc(~~cx, ~~cy, r, 0, Math.PI * 2); g.clip();
    g.drawImage(earthImg, ~~(cx - r), ~~(cy - r), d, d);
    g.restore();
    return;
  }
  // fallback procedural
  g.save();
  g.beginPath(); g.arc(~~cx, ~~cy, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#1a3a88'; g.fillRect(~~(cx-r), ~~(cy-r), r*2, r*2);
  g.fillStyle = '#226633';
  g.fillRect(~~(cx-r*.6), ~~(cy-r*.3), ~~(r*.55), ~~(r*.7));
  g.fillRect(~~(cx-r*.05),~~(cy-r*.6), ~~(r*.35), ~~(r*.95));
  g.fillStyle = '#cce8ff';
  g.fillRect(~~(cx-r*.9), ~~(cy-r*.2), ~~(r*.65), ~~(r*.18));
  g.fillRect(~~(cx+r*.1), ~~(cy+r*.1), ~~(r*.55), ~~(r*.16));
  g.fillStyle = '#ddeeff';
  g.fillRect(~~(cx-r), ~~(cy-r),     r*2, ~~(r*.28));
  g.fillRect(~~(cx-r), ~~(cy+r*.72), r*2, ~~(r*.28));
  g.restore();
}

function drawMoonOrb(cx, cy, r) {
  if (moonImgReady) {
    const d = r * 2;
    g.save();
    g.beginPath(); g.arc(~~cx, ~~cy, r, 0, Math.PI * 2); g.clip();
    g.drawImage(moonImg, ~~(cx - r), ~~(cy - r), d, d);
    g.restore();
    return;
  }
  // fallback procedural
  g.save();
  g.beginPath(); g.arc(~~cx, ~~cy, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#b8b8b8'; g.fillRect(~~(cx-r), ~~(cy-r), r*2, r*2);
  g.fillStyle = '#888888';
  g.fillRect(~~(cx-r*.45), ~~(cy-r*.35), ~~(r*.4), ~~(r*.35));
  g.fillRect(~~(cx+r*.2),  ~~(cy+r*.15), ~~(r*.3), ~~(r*.3));
  g.fillRect(~~(cx-r*.55), ~~(cy+r*.1),  ~~(r*.22),~~(r*.22));
  g.restore();
}

function drawCelestialBodies() {
  if (surface === 'earth') {
    const mx = W * 0.82 - cam.x * 0.03;
    drawMoonOrb(mx, H * 0.22, 20);
  } else if (surface === 'moon') {
    const ex = W * 0.75 - cam.x * 0.04;
    drawEarth(ex, H * 0.26, 24);
  } else if (surface === 'mars') {
    const ex = W * 0.68 - cam.x * 0.03;
    const mx = W * 0.86 - cam.x * 0.05;
    drawEarth(ex, H * 0.22, 13);
    drawMoonOrb(mx, H * 0.15, 7);
  }
}

function drawMountains() {
  for (const layer of mountainLayers) {
    g.fillStyle = layer.color;
    g.beginPath();
    g.moveTo(-10, GROUND_Y);
    for (const p of layer.peaks)
      g.lineTo(~~(p.wx - cam.x * layer.parallax), GROUND_Y - p.h);
    g.lineTo(WORLD_W + 10, GROUND_Y);
    g.closePath();
    g.fill();
  }
}

function drawLaunchpad() {
  const lx = ~~(LAUNCH_X - cam.x);
  if (lx > W + 50 || lx < -120) return;

  if (launchpadImgReady) {
    const ih = 36;
    const iw = ~~(launchpadImg.naturalWidth * ih / launchpadImg.naturalHeight);
    g.drawImage(launchpadImg, lx - 8, GROUND_Y - ih, iw, ih);
    return;
  }

  // fallback: procedural launchpad
  const TOWER_H = SH + 14;
  rect(lx - 1, GROUND_Y - TOWER_H, 5, TOWER_H, C.pad);
  rect(lx,     GROUND_Y - TOWER_H, 1, TOWER_H, C.padHi + '44');

  for (let by = GROUND_Y - 10; by > GROUND_Y - TOWER_H + 2; by -= 11)
    rect(lx - 1, by, 5, 1, C.padHi);

  rect(lx - 1, GROUND_Y - TOWER_H - 2, 5, 2, C.padAcc + '55');

  const ARM_Y = GROUND_Y - 6 - ~~(SH * 0.7);
  rect(lx + 4, ARM_Y, 20, 2, C.pad);
  rect(lx + 4, ARM_Y, 20, 1, C.padHi + '88');
  rect(lx + 24, ARM_Y - 4, 2, 8, C.padHi);
  rect(lx + 24, ARM_Y - 4, 1, 8, C.padAcc + '44');

  rect(lx - 8, GROUND_Y - 6, 38, 6, C.pad);
  rect(lx - 8, GROUND_Y - 7, 38, 1, C.padHi);

  rect(lx - 6, GROUND_Y - 11, 3, 5, C.padHi + '99');
  rect(lx + 22, GROUND_Y - 11, 3, 5, C.padHi + '99');

  g.globalAlpha = 0.5;
  txt('SX', lx - 1, GROUND_Y - 9, C.padAcc, 4);
  g.globalAlpha = 1;
}

function drawGround() {
  const def = SURFACE_DEFS[surface];
  rect(0, GROUND_Y, W, H - GROUND_Y, def.ground);
  hline(0, W, GROUND_Y, def.groundL);
}

function drawLandscape() {
  for (const f of landscape) {
    if (f.type !== 'water') continue;
    const sx = ~~(f.x - cam.x), sw = f.width;
    if (sx > W + sw || sx + sw < 0) continue;

    if (surface === 'moon') {
      // frozen — bright white ice with grey cracks
      g.fillStyle = '#c0ccd8'; g.fillRect(sx, GROUND_Y, sw, H - GROUND_Y + 2);
      g.fillStyle = '#ddeeff'; g.fillRect(sx, GROUND_Y - 1, sw, 2);
      g.fillStyle = '#8899aa';
      for (let i = 6; i < sw; i += 11) {
        g.fillRect(sx + i,     GROUND_Y,     1, 4);
        g.fillRect(sx + i + 4, GROUND_Y + 1, 1, 3);
        g.fillRect(sx + i + 2, GROUND_Y,     3, 1);
      }
    } else if (surface === 'mars') {
      // frozen CO2 / dirty ice — muted orange-white
      g.fillStyle = '#b89878'; g.fillRect(sx, GROUND_Y, sw, H - GROUND_Y + 2);
      g.fillStyle = '#d4b898'; g.fillRect(sx, GROUND_Y - 1, sw, 2);
      g.fillStyle = '#806050';
      for (let i = 5; i < sw; i += 13) {
        g.fillRect(sx + i,     GROUND_Y,     1, 5);
        g.fillRect(sx + i + 5, GROUND_Y + 2, 1, 3);
        g.fillRect(sx + i + 2, GROUND_Y + 1, 4, 1);
      }
    } else {
      // earth — animated water
      g.fillStyle = '#0a1830'; g.fillRect(sx, GROUND_Y, sw, H - GROUND_Y + 2);
      g.fillStyle = '#0e2248'; g.fillRect(sx, GROUND_Y - 1, sw, 2);
      const t = Date.now() / 750;
      g.fillStyle = '#17335a';
      for (let i = 0; i < sw; i += 7)
        if (Math.sin(t + i * 0.35) > 0.3) g.fillRect(sx + i, GROUND_Y - 1, 4, 1);
    }
  }

  for (const f of landscape) {
    if (f.type === 'water') continue;
    const sx = ~~(f.x - cam.x);
    if (sx > W + 55 || sx < -55) continue;
    g.save();
    g.translate(sx, GROUND_Y - (f.beamLift || 0));
    if (f.flip && f.type !== 'fuelpad') g.scale(-1, 1);
    switch (f.type) {
      case 'fuelpad': {
        const pw = 20;
        g.fillStyle = '#2a3a4a'; g.fillRect(-pw/2, 0, pw, 3);
        g.fillStyle = '#3d5566'; g.fillRect(-pw/2, 0, pw, 1);
        g.fillStyle = '#00ffcc';
        g.fillRect(-4, 1, 2, 2); g.fillRect(2, 1, 2, 2); g.fillRect(-4, 2, 8, 1);
        if (Math.floor(Date.now()/450)%2) {
          g.fillStyle = '#ff6600';
          g.fillRect(-pw/2, 0, 2, 1); g.fillRect(pw/2-2, 0, 2, 1);
        }
        break;
      }
      case 'gator':
        g.fillStyle='#2d5a1b'; g.fillRect(-9,-2,18,2);
        g.fillStyle='#3a7022'; g.fillRect(7,-3,6,2);
        g.fillStyle='#ffcc00'; g.fillRect(11,-3,1,1);
        g.fillStyle='#1e3d10'; g.fillRect(7,-1,6,1);
        g.fillStyle='#254c16'; g.fillRect(-13,-1,5,1);
        break;
      case 'palm':
        g.fillStyle='#8b5e15'; g.fillRect(-1,-20,3,20);
        g.fillStyle='#228b22';
        g.fillRect(-9,-21,18,2); g.fillRect(-7,-23,14,2); g.fillRect(-4,-25,8,2);
        g.fillStyle='#5d3010'; g.fillRect(-2,-21,2,2); g.fillRect(1,-20,2,2);
        break;
      case 'cactus':
        g.fillStyle='#4a8c3a';
        g.fillRect(-2,-18,4,18); g.fillRect(-8,-14,6,3); g.fillRect(-8,-18,3,5);
        g.fillRect(2,-11,6,3);   g.fillRect(5,-15,3,5);
        break;
      case 'barn':
        g.fillStyle='#8b1a1a'; g.fillRect(-8,-10,16,10);
        g.fillStyle='#5c1010'; g.fillRect(-2,-7,4,7);
        g.fillStyle='#cc2222'; g.fillRect(-9,-13,18,3);
        g.fillStyle='#dd3333'; g.fillRect(-5,-16,10,3);
        g.fillStyle='#ffffff'; g.fillRect(-6,-9,3,3);
        g.fillStyle='#8b1a1a'; g.fillRect(-5,-8,1,2); g.fillRect(-6,-8,3,1);
        break;
      case 'car':
        g.fillStyle='#556677'; g.fillRect(-9,-4,18,4);
        g.fillStyle='#445566'; g.fillRect(-6,-7,11,3);
        g.fillStyle='#88aacc'; g.fillRect(-5,-6,4,2); g.fillRect(1,-6,4,2);
        g.fillStyle='#cc4400'; g.fillRect(-9,-2,2,1);
        g.fillStyle='#ffff88'; g.fillRect(7,-2,2,1);
        g.fillStyle='#222';    g.fillRect(-7,0,3,1); g.fillRect(5,0,3,1);
        if (Math.floor(Date.now()/400)%2) { g.fillStyle='#cccccc'; g.fillRect(6,-10,2,3); }
        break;
      case 'pump':
        g.fillStyle='#888877'; g.fillRect(-1,-16,2,13);
        g.fillStyle='#777766'; g.fillRect(-9,-16,10,2);
        g.fillStyle='#aaa999'; g.fillRect(-10,-17,4,3);
        g.fillStyle='#cc4400'; g.fillRect(0,-15,2,2);
        g.fillStyle='#666655'; g.fillRect(-4,-3,8,3);
        break;
      case 'cow':
        g.fillStyle='#f2f0e8'; g.fillRect(-9,-6,14,6);
        g.fillStyle='#2a2a1a'; g.fillRect(-5,-5,4,3); g.fillRect(1,-6,3,3);
        g.fillStyle='#f2f0e8'; g.fillRect(4,-9,6,4);
        g.fillStyle='#ffaaaa'; g.fillRect(8,-8,2,1);
        g.fillStyle='#d4aa30'; g.fillRect(4,-9,2,2); g.fillRect(7,-9,2,2);
        g.fillStyle='#ddd8cc';
        g.fillRect(-7,0,2,3); g.fillRect(-3,0,2,3); g.fillRect(2,0,2,3); g.fillRect(5,0,2,3);
        break;
      case 'flamingo':
        g.fillStyle='#ff6eb4'; g.fillRect(-3,-12,6,5); g.fillRect(1,-17,4,4);
        g.fillStyle='#000';    g.fillRect(1,-17,1,1);
        g.fillStyle='#ff4500'; g.fillRect(4,-16,4,1);
        g.fillStyle='#ff8c00'; g.fillRect(0,-7,1,7); g.fillRect(0,0,3,1);
        break;
      case 'rock':
        g.fillStyle='#6a6655'; g.fillRect(-7,-6,14,6);
        g.fillStyle='#7a7765'; g.fillRect(-9,-3,18,3);
        g.fillStyle='#5a5545'; g.fillRect(-7,-6,2,3);
        g.fillStyle='#888877'; g.fillRect(-4,-7,6,1);
        break;
      case 'sign':
        g.fillStyle='#8b6914'; g.fillRect(-1,-14,2,14);
        g.fillStyle='#cc1111'; g.fillRect(-8,-14,16,7);
        g.fillStyle='#ffff44'; g.fillRect(-1,-12,2,3); g.fillRect(-1,-8,2,1);
        break;
      case 'bigfoot':
        // Patterson-Gimlin stride: walking, head turned back, arms swinging
        g.fillStyle='#3d1e09';
        g.fillRect(-2,-26,4,2);    // sagittal crest
        g.fillRect(-3,-24,7,7);    // head (turned back/left)
        g.fillRect( 0,-17,4,3);    // neck
        g.fillRect(-4,-16,13,4);   // broad shoulders
        g.fillRect(-2,-12,10,12);  // torso
        g.fillRect(-6,-15,3,11);   // left arm (swinging back)
        g.fillRect(-7, -4,3, 5);   // left forearm/hand
        g.fillRect( 8,-14,3,10);   // right arm (swinging forward)
        g.fillRect( 9, -4,2, 5);   // right forearm
        g.fillRect(-3, -1,5, 6);   // left leg (forward stride)
        g.fillRect( 3, -1,4, 4);   // right leg (back)
        g.fillStyle='#281205';
        g.fillRect(-2,-12,2,12);   // body shadow
        g.fillRect(-3,-24,2, 7);   // head shadow
        g.fillStyle='#5a2e10';
        g.fillRect(-2,-24,5, 1);   // head highlight
        g.fillRect(-4,-17,12,1);   // shoulder highlight
        g.fillStyle='#ffffff';     // white eyes
        g.fillRect(-2,-22,2,2);
        g.fillRect( 0,-22,1,1);
        g.fillStyle='#1e0d04';     // big feet
        g.fillRect(-5, 5,7,2);
        g.fillRect( 3, 3,6,2);
        break;
      case 'railgun': {
        // Electromagnetic mass driver — single rail at 30° above horizontal
        // Base platform
        g.fillStyle = '#3a3a55';
        g.fillRect(-22, -2, 46, 2);
        g.fillStyle = '#5a5a6a';
        g.fillRect(-22, -2, 46, 1);
        g.fillStyle = '#ffcc00';
        g.fillRect(-22, 0, 46, 1);

        // Left support pillar — breech end (shorter)
        g.fillStyle = '#5a5a78';
        g.fillRect(-18, -12, 4, 12);
        g.fillStyle = '#7a7a98';
        g.fillRect(-18, -12, 1, 12);

        // Right support pillar — muzzle end (taller, ~30px)
        g.fillStyle = '#5a5a78';
        g.fillRect(17, -32, 4, 32);
        g.fillStyle = '#7a7a98';
        g.fillRect(17, -32, 1, 32);

        // Horizontal cross-brace halfway up
        g.fillStyle = '#4a4a68';
        g.fillRect(-14, -14, 30, 1);

        // Angled rail at 30° above horizontal
        g.save();
        g.translate(-16, -10);
        g.rotate(-30 * Math.PI / 180);
        const RL = 42;
        // Outer channel (dark trough)
        g.fillStyle = '#252540';
        g.fillRect(-1, -4, RL + 2, 8);
        // Rail bar
        g.fillStyle = '#8899cc';
        g.fillRect(0, -2, RL, 4);
        // Top highlight
        g.fillStyle = '#aabcdf';
        g.fillRect(0, -2, RL, 1);
        // Bottom shadow
        g.fillStyle = '#3a3a55';
        g.fillRect(0, 2, RL, 1);
        // EM coil rings
        for (let ci = 6; ci < RL - 4; ci += 9) {
          g.fillStyle = '#00ccff';
          g.fillRect(ci, -3, 3, 6);
          g.fillStyle = '#44eeff';
          g.fillRect(ci, -3, 3, 1);
        }
        // Muzzle aperture
        g.fillStyle = '#ff8800';
        g.fillRect(RL - 1, -4, 5, 8);
        g.fillStyle = '#ffaa44';
        g.fillRect(RL - 1, -4, 5, 1);
        g.restore();
        break;
      }
      // ── Moon ─────────────────────────────────────────────────────────────
      case 'greyalien':
        // big teardrop head
        g.fillStyle='#a0a0b8'; g.fillRect(-5,-14,10,8);
        g.fillStyle='#b0b0c8'; g.fillRect(-4,-15,8,3);   // top of head
        g.fillStyle='#8888a0'; g.fillRect(-6,-11,12,5);  // wide cheeks
        // enormous black eyes
        g.fillStyle='#08080f'; g.fillRect(-5,-13,4,4);
        g.fillStyle='#08080f'; g.fillRect(1,-13,4,4);
        // eye shine
        g.fillStyle='#3333aa'; g.fillRect(-4,-13,1,1);
        g.fillStyle='#3333aa'; g.fillRect(2,-13,1,1);
        // tiny slit mouth
        g.fillStyle='#556655'; g.fillRect(-2,-8,4,1);
        // skinny body
        g.fillStyle='#9898b0'; g.fillRect(-2,-6,4,6);
        // long spindly arms
        g.fillStyle='#9898b0'; g.fillRect(-6,-5,4,1); g.fillRect(2,-5,4,1);
        g.fillStyle='#8888a0'; g.fillRect(-7,-5,1,2); g.fillRect(6,-5,1,2);
        // legs
        g.fillStyle='#9898b0'; g.fillRect(-3,0,2,3); g.fillRect(1,0,2,3);
        break;
      case 'moonhabitat':
        // white rectangular module
        g.fillStyle='#d8d8ec'; g.fillRect(-10,-9,20,9);
        g.fillStyle='#eeeeff'; g.fillRect(-10,-9,20,1);    // top highlight
        g.fillStyle='#b0b0c4'; g.fillRect(-10,-9,1,9);     // left shadow
        // dome on top
        g.fillStyle='#e8e8f8'; g.fillRect(-6,-13,12,4);
        g.fillStyle='#f4f4ff'; g.fillRect(-5,-14,10,2);
        g.fillStyle='#ccccdd'; g.fillRect(-4,-15,8,1);     // dome cap
        // porthole windows
        g.fillStyle='#5599cc'; g.fillRect(-7,-7,4,4);
        g.fillStyle='#88bbee'; g.fillRect(-7,-7,4,1);
        g.fillStyle='#5599cc'; g.fillRect(3,-7,4,4);
        g.fillStyle='#88bbee'; g.fillRect(3,-7,4,1);
        // airlock door
        g.fillStyle='#c0c0d8'; g.fillRect(-2,-4,4,4);
        g.fillStyle='#aaaacc'; g.fillRect(-1,-3,1,1);      // handle
        break;
      case 'crater':
        g.fillStyle='#555555'; g.fillRect(-12,-1,24,1);  // outer rim
        g.fillStyle='#888888'; g.fillRect(-11,-2,22,1);  // rim highlight
        g.fillStyle='#404040'; g.fillRect(-8, -1,16,2);  // bowl shadow
        g.fillStyle='#595959'; g.fillRect(-6, -1,12,1);  // inner floor
        break;
      case 'moonrock':
        g.fillStyle='#686868'; g.fillRect(-5,-7,10,7);
        g.fillStyle='#888888'; g.fillRect(-5,-7,10,1);
        g.fillStyle='#4a4a4a'; g.fillRect(-5,-7,2,7);
        g.fillStyle='#777777'; g.fillRect(-3,-8,5,1);
        break;
      // ── Mars ─────────────────────────────────────────────────────────────
      case 'greenalien':
        // antenna
        g.fillStyle='#33aa33'; g.fillRect(0,-18,1,4);
        g.fillStyle='#66dd44'; g.fillRect(-1,-19,3,2);  // antenna bulb
        // bulbous head
        g.fillStyle='#44bb44'; g.fillRect(-5,-14,10,8);
        g.fillStyle='#55cc55'; g.fillRect(-4,-15,8,3);
        g.fillStyle='#33aa33'; g.fillRect(-6,-12,12,5); // wide jaw
        // red eyes (Mars alien = red eyes)
        g.fillStyle='#ff2200'; g.fillRect(-4,-13,3,3);
        g.fillStyle='#ff2200'; g.fillRect(1,-13,3,3);
        g.fillStyle='#ff6644'; g.fillRect(-3,-13,1,1);  // eye glint
        g.fillStyle='#ff6644'; g.fillRect(2,-13,1,1);
        // sinister grin
        g.fillStyle='#226622'; g.fillRect(-3,-8,7,1);
        g.fillStyle='#eeffee'; g.fillRect(-2,-8,1,1); g.fillRect(1,-8,1,1); g.fillRect(3,-8,1,1);
        // chunky body
        g.fillStyle='#44bb44'; g.fillRect(-3,-6,6,6);
        // tentacle arms
        g.fillStyle='#33aa33';
        g.fillRect(-7,-5,4,1); g.fillRect(-8,-4,4,1); g.fillRect(-8,-3,3,1);
        g.fillRect(3,-5,4,1);  g.fillRect(4,-4,4,1);  g.fillRect(5,-3,3,1);
        // legs
        g.fillStyle='#33aa33'; g.fillRect(-2,0,2,4); g.fillRect(1,0,2,4);
        g.fillStyle='#44bb44'; g.fillRect(-3,3,2,1); g.fillRect(2,3,2,1); // feet
        break;
      case 'marshabitat':
        // main pressurised module
        g.fillStyle='#d4ccc4'; g.fillRect(-12,-8,24,8);
        g.fillStyle='#eee8e0'; g.fillRect(-12,-8,24,1);   // top highlight
        g.fillStyle='#a09890'; g.fillRect(-12,-8,1,8);    // shadow
        // dome
        g.fillStyle='#ddd8d0'; g.fillRect(-7,-13,14,5);
        g.fillStyle='#eee8e0'; g.fillRect(-6,-14,12,2);
        g.fillStyle='#d8d4cc'; g.fillRect(-4,-15,8,1);
        // solar panel arm + panel
        g.fillStyle='#777770'; g.fillRect(12,-6,5,1);
        g.fillStyle='#223344'; g.fillRect(16,-9,5,6);
        g.fillStyle='#334455'; g.fillRect(16,-9,5,1);
        g.fillStyle='#445566'; g.fillRect(18,-9,1,6);    // panel divider
        // porthole
        g.fillStyle='#6699bb'; g.fillRect(-4,-7,8,5);
        g.fillStyle='#99ccee'; g.fillRect(-4,-7,8,1);
        // airlock
        g.fillStyle='#bbb4ac'; g.fillRect(-3,-3,6,3);
        g.fillStyle='#999090'; g.fillRect(-1,-2,1,1);
        break;
      case 'marspyramid':
        // two-tone pyramid (lit left face, shadowed right face)
        for (let h = 0; h < 20; h++) {
          const w = ~~(h * 0.6);
          g.fillStyle = '#7a3018';
          g.fillRect(-w, -20 + h, w, 1);      // lit left face
          g.fillStyle = '#4a1808';
          g.fillRect(0,  -20 + h, w, 1);      // shadowed right face
        }
        // capstone highlight
        g.fillStyle='#aa4828'; g.fillRect(-1,-20,2,1);
        // sand drift at base
        g.fillStyle='#8b3412'; g.fillRect(-12,-1,24,1);
        break;
      case 'marsrock':
        g.fillStyle='#7a2c0e'; g.fillRect(-6,-8,12,8);
        g.fillStyle='#a84020'; g.fillRect(-6,-8,12,1);
        g.fillStyle='#5a1c06'; g.fillRect(-6,-8,2,8);
        g.fillStyle='#9a3818'; g.fillRect(-3,-9,6,1);
        break;
      case 'marsmound':
        g.fillStyle='#6a2008'; g.fillRect(-14,-4,28,4);
        g.fillStyle='#8a3018'; g.fillRect(-12,-6,24,2);
        g.fillStyle='#a04020'; g.fillRect(-10,-7,20,1);
        g.fillStyle='#5a1808'; g.fillRect(-14,-4,3,4);
        break;
      case 'marsdune':
        g.fillStyle='#8b3412'; g.fillRect(-18,-3,36,3);
        g.fillStyle='#aa4820'; g.fillRect(-14,-5,28,2);
        g.fillStyle='#7a2808'; g.fillRect(-18,-3,4,3);
        break;
    }
    // exclamation above cow when targeted by UFO
    if (f.targeted && Math.floor(Date.now() / 300) % 2) {
      g.font = "5px 'Press Start 2P', monospace";
      g.fillStyle = '#ffff44';
      g.textAlign = 'center';
      g.fillText('!', 0, -14);
      g.textAlign = 'left';
    }
    g.restore();
  }
}

function drawCandles() {
  CANDLES.forEach((c, i) => {
    const wx = candleWorldX(i) - cam.x;
    if (wx + CNDL_W < 0 || wx > W + CNDL_W) return;

    const bull     = c.bull;
    const bodyCol  = bull ? C.bull   : C.bear;
    const darkCol  = bull ? C.bullDk : C.bearDk;
    const hiCol    = bull ? C.bullHi : C.bearHi;
    const bodyTop  = ~~priceY(Math.max(c.open, c.close));
    const bodyBot  = ~~priceY(Math.min(c.open, c.close));
    const wickTop  = ~~priceY(c.high);
    const wickBot  = ~~priceY(c.low);
    const bx       = ~~(wx + (CNDL_W - BODY_W) / 2);
    const wickX    = ~~(wx + CNDL_W / 2);
    const bh       = Math.max(2, bodyBot - bodyTop);

    vline(wickX, wickTop, bodyTop, C.wick);
    vline(wickX, bodyBot, wickBot, C.wick);
    rect(bx, bodyTop, BODY_W, bh, bodyCol);
    rect(bx, bodyTop, 1, bh, darkCol);
    rect(bx + BODY_W - 1, bodyTop, 1, bh, darkCol);
    hline(bx, bx + BODY_W, bodyTop, hiCol + '55');

    if (i === checkpoint && state === 'play') {
      const blink = Math.floor(Date.now() / 300) % 2;
      if (blink) {
        hline(bx - 2, bx + BODY_W + 2, bodyTop - 1, C.yellow);
        hline(bx - 2, bx + BODY_W + 2, bodyTop,     C.yellow + '88');
      }
    }
    if (i < checkpoint) {
      hline(bx, bx + BODY_W, bodyTop, C.green + '88');
    }
  });
}
