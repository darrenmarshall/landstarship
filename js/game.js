// ─── GAME STATE ──────────────────────────────────────────────────────────────
let ship, cam, keys, state, checkpoint, score, msg, msgTimer, totalFuel;
let lives, lastLanded, godMode = false;
let gameTimer = 0;
let surface = 'earth';
let ticker = 'TSLA';
let stockCache = {};
let practiceMode = false;

// autonomous landing (FSD)
let autoLandUnlocked = false;
let autoLandMode = false;
let autoLandCount = 0;
let landingsSinceFsdEmpty = 0;

// ui state
let gameOverAnim = 0;
let leaderboardPrev = 'title';

// leaderboard
let nameChars = ['A', 'A', 'A'];
let nameCursor = 0;
let leaderboardData = [];
let leaderboardLoading = false;

async function submitScore() {
  leaderboardPrev = 'title';
  leaderboardLoading = true;
  leaderboardData = [];
  state = 'leaderboard';
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nameChars.join(''), score, time: gameTimer, surface }),
    });
    leaderboardData = await res.json();
  } catch { leaderboardData = []; }
  leaderboardLoading = false;
}

async function fetchLeaderboard() {
  leaderboardPrev = state;
  leaderboardLoading = true;
  leaderboardData = [];
  state = 'leaderboard';
  try {
    const res = await fetch('/api/leaderboard');
    leaderboardData = await res.json();
  } catch { leaderboardData = []; }
  leaderboardLoading = false;
}

function formatTime(frames) {
  const totalMs = frames * 1000 / 60;
  const m  = ~~(totalMs / 60000);
  const s  = ~~((totalMs % 60000) / 1000);
  const cs = ~~((totalMs % 1000) / 10);
  return `${m}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
}

function spawnOnPad() {
  ship = {
    x: LAUNCH_X + 17,
    y: GROUND_Y - 3 - SH / 2,
    vx: 0, vy: 0, ang: 0,
    fuel: totalFuel,
    thrusting: false,
    onPad: true,
    launchCooldown: 0,
  };
  cam = { x: 0 };
}

function godPlace(i) {
  const bull = CANDLES[i].bull;
  score += bull ? 300 : 200;
  lastLanded = i;
  checkpoint = i + 1;
  particles = [];
  spawnLand(padCX(i), padY(i));
  if (checkpoint >= NUM_CANDLES) { state = 'win'; return; }
  ship.x = padCX(i); ship.y = padY(i) - SH / 2;
  ship.vx = 0; ship.vy = 0; ship.ang = 0;
  ship.onPad = true; ship.launchCooldown = 0; ship.fuel = totalFuel;
  if (!autoLandUnlocked && lastLanded >= 2) {
    autoLandUnlocked = true;
    msg = 'FSD ENABLED  HIT F TO ENGAGE'; msgTimer = 240;
  }
  state = 'landed';
  cam.x = Math.max(0, ship.x - W / 2);
}

function applyStockData(sym) {
  const data = stockCache[sym];
  if (data && data.length >= 10) {
    CANDLES    = data.length >= NUM_CANDLES ? data.slice(0, NUM_CANDLES)
               : [...data, ...genCandles(NUM_CANDLES - data.length)];
    dataSource = 'LIVE 15M';
  } else {
    CANDLES    = genCandles(NUM_CANDLES);
    dataSource = 'SIM';
  }
}

function startPractice() {
  practiceMode = true;
  keys = {}; state = 'play'; score = 0;
  msg = ''; msgTimer = 0; totalFuel = 900; particles = [];
  lives = 99; lastLanded = -1; checkpoint = 0;
  satellites = []; gameTimer = 0; nextSatSpawn = 99999;
  ufo = null; glitchTimer = 0; nextUfoSpawn = 99999;
  tesla = null; nextTeslaSpawn = 99999;
  autoLandUnlocked = false; autoLandMode = false; autoLandCount = 0; landingsSinceFsdEmpty = 0;
  gameOverAnim = 0;
  genMountains();
  // simple landscape: just 3 fuel pads, no other features
  landscape = [
    { type: 'fuelpad', x: 150 },
    { type: 'fuelpad', x: 320 },
    { type: 'fuelpad', x: 500 },
  ];
  spawnOnPad();
}

function startGame() {
  applyStockData(ticker);
  practiceMode = false;
  keys = {}; state = 'play'; checkpoint = 0; score = 0;
  msg = ''; msgTimer = 0; totalFuel = 900; particles = [];
  lives = 3; lastLanded = -1;
  satellites = []; gameTimer = 0; nextSatSpawn = 900;
  ufo = null; glitchTimer = 0; nextUfoSpawn = 1800;
  tesla = null; nextTeslaSpawn = 2520; teslaPhase = 0;
  railgunProjectiles = []; nextRailgunFire = -1; railgunTriggered = false;
  autoLandUnlocked = false; autoLandMode = false; autoLandCount = 0; landingsSinceFsdEmpty = 0;
  gameOverAnim = 0;
  if (surface !== 'earth') {
    const gravLabel = surface === 'moon' ? 'LUNAR GRAVITY — THRUSTERS CRITICAL' : 'MARS GRAVITY — FUEL EFFICIENCY HIGH';
    msg = gravLabel; msgTimer = 210;
  }
  genLandscape();
  spawnOnPad();
}

// ─── INPUT ───────────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  keys[e.code] = true;

  if (e.code === 'Escape' && state !== 'loading' && state !== 'title') {
    state = 'title';
    autoLandMode = false;
  }

  if (e.code === 'KeyG' && state !== 'loading' && state !== 'title') {
    godMode = !godMode;
    msg = godMode ? 'GOD MODE ON' : 'GOD MODE OFF'; msgTimer = 80;
  }

  if (e.code === 'KeyF' && autoLandUnlocked && autoLandCount < 3 && (state === 'play' || state === 'landed')) {
    autoLandMode = !autoLandMode;
    msg = autoLandMode ? 'FSD ENGAGED' : 'FSD OFF'; msgTimer = 90;
  }

  if (godMode && !e.repeat && (state === 'play' || state === 'landed')) {
    if (e.code === 'ArrowRight') godPlace(Math.min(checkpoint, NUM_CANDLES - 1));
    if (e.code === 'ArrowLeft')  godPlace(Math.max(0, (lastLanded < 1 ? 0 : lastLanded - 1)));
  }

  if (e.code === 'Tab' && (state === 'title' || state === 'gameover' || state === 'win')) {
    const i = SURFACE_ORDER.indexOf(surface);
    surface = SURFACE_ORDER[(i + 1) % SURFACE_ORDER.length];
  }

  if (state === 'title') {
    if (e.code === 'KeyP') startPractice();
    if (e.code === 'KeyL') fetchLeaderboard();
    if (e.code === 'KeyT') {
      ticker = ticker === 'TSLA' ? 'SPCE' : 'TSLA';
      applyStockData(ticker);
    }
  }
  if (state === 'gameover' && e.code === 'KeyL') fetchLeaderboard();
  if (state === 'gameover' && e.code === 'Enter') {
    nameChars = ['A', 'A', 'A'];
    nameCursor = 0;
    state = 'nameinput';
  }

  if (state === 'win' && e.code === 'Enter') {
    nameChars = ['A', 'A', 'A'];
    nameCursor = 0;
    state = 'nameinput';
  }

  if (state === 'nameinput') {
    const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const idx   = ALPHA.indexOf(nameChars[nameCursor]);
    if (e.code === 'ArrowUp')   nameChars[nameCursor] = ALPHA[(idx - 1 + ALPHA.length) % ALPHA.length];
    if (e.code === 'ArrowDown') nameChars[nameCursor] = ALPHA[(idx + 1) % ALPHA.length];
    if (e.code === 'ArrowRight' || e.code === 'Enter') {
      if (nameCursor < 2) { nameCursor++; }
      else { submitScore(); }
    }
    if (e.code === 'ArrowLeft' && nameCursor > 0) nameCursor--;
  }

  if (state === 'leaderboard' && (e.code === 'Space' || e.code === 'Enter')) {
    state = leaderboardPrev;
  } else if (e.code === 'Space') {
    if (state === 'title')    startGame();
    if (state === 'gameover') { practiceMode = false; startGame(); }
    if (state === 'win')      { practiceMode = false; startGame(); }
  }
  e.preventDefault();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });

// ─── FRAME ───────────────────────────────────────────────────────────────────
function frame() {
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);

  if      (state === 'loading')     drawLoading();
  else if (state === 'title')       drawTitle();
  else if (state === 'gameover')    { gameOverAnim++; drawGameOver(); }
  else if (state === 'win')         drawWin();
  else if (state === 'nameinput')   drawNameInput();
  else if (state === 'leaderboard') drawLeaderboard();
  else {
    gameTimer++;
    if (state === 'crashed' && msgTimer <= 0) state = 'play';
    if (state === 'refueling') {
      refuelTimer++;
      ship.fuel = Math.min(totalFuel, ship.fuel + totalFuel / 120);
      if (refuelTimer >= 120) { ship.fuel = totalFuel; state = 'play'; msg = 'FUELED UP'; msgTimer = 90; }
    }
    drawSky(); drawStars(); drawCelestialBodies(); drawMountains(); drawGround(); drawLandscape();
    if (!practiceMode) drawCandles();
    drawSatellites(); drawUFO(); drawTesla(); drawRailgunProjectiles(); drawParticles(); drawShip(); drawLaunchpad(); drawHUD(); drawMessage();
    tickShip(); tickParticles(); tickSatellites(); tickUFO(); tickTesla(); tickRailgun();
    if (msgTimer > 0) msgTimer--;
  }

  ctx.drawImage(buf, 0, 0);
  drawGlitch();
  drawScanlines();
  requestAnimationFrame(frame);
}

// ─── BOOT ────────────────────────────────────────────────────────────────────
state = 'loading';
keys  = {};
ship  = { x:0, y:0, vx:0, vy:0, ang:0, fuel:0, thrusting:false, onPad:false, launchCooldown:0 };
cam   = { x:0 };
particles = [];
score = 0; msg = ''; msgTimer = 0; totalFuel = 900; checkpoint = 0;
requestAnimationFrame(frame);

Promise.all([
  document.fonts.ready,
  fetchStockData('TSLA'),
  fetchStockData('SPCE'),
  new Promise(r => { rocketmanImg.onload = rocketmanImg.onerror = () => { rocketmanImgReady = rocketmanImg.complete && rocketmanImg.naturalWidth > 0; r(); }; }),
  new Promise(r => { earthImg.onload = earthImg.onerror = () => { earthImgReady = earthImg.complete && earthImg.naturalWidth > 0; r(); }; }),
  new Promise(r => { moonImg.onload = moonImg.onerror = () => { moonImgReady = moonImg.complete && moonImg.naturalWidth > 0; r(); }; }),
  new Promise(r => { launchpadImg.onload = launchpadImg.onerror = () => { launchpadImgReady = launchpadImg.complete && launchpadImg.naturalWidth > 0; r(); }; }),
]).then(([, tslaCandles, spceCandles]) => {
  stockCache = { TSLA: tslaCandles, SPCE: spceCandles };
  applyStockData(ticker);
  tShip = {
    x:   W * (0.15 + Math.random() * 0.7),
    y:   H * (0.15 + Math.random() * 0.6),
    vx:  (Math.random() - 0.5) * 0.35,
    vy:  (Math.random() - 0.5) * 0.25,
    ang: Math.random() * 360,
  };
  tParticles = [];
  state = 'title';
});
