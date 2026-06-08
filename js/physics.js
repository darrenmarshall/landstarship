// ─── PHYSICS ─────────────────────────────────────────────────────────────────
// Normalize angle to effective 0–180° deviation from upright (handles full 360°)
function normAng(a) { a = ((a % 360) + 360) % 360; return a > 180 ? 360 - a : a; }
function tickShip() {
  if (state !== 'play' && state !== 'landed' && state !== 'refueling') return;
  if (keys['ArrowLeft']  || keys['KeyA']) ship.ang -= ROTATE_SPD;
  if (keys['ArrowRight'] || keys['KeyD']) ship.ang += ROTATE_SPD;

  const thrusting = (keys['ArrowUp'] || keys['KeyW']) && ship.fuel > 0;
  ship.thrusting  = thrusting;
  if (thrusting) {
    if (state === 'landed')    resumeFromLanding();
    if (state === 'refueling') { state = 'play'; }
    if (state !== 'win') ship.onPad = false;
    const rad = ship.ang * Math.PI / 180;
    ship.vx += Math.sin(rad) * THRUST;
    ship.vy -= Math.cos(rad) * THRUST;
    ship.fuel -= 1;
    spawnThrust(ship.x, ship.y, ship.ang);
  }

  if (ship.onPad) return;

  ship.vy += SURFACE_DEFS[surface].gravity;
  ship.vx *= 0.998;
  ship.x  += ship.vx;
  ship.y  += ship.vy;
  ship.x   = Math.max(SW/2, Math.min(WORLD_W - SW/2, ship.x));

  const targetCam = ship.x - W / 2;
  const maxCam = practiceMode ? targetCam : Math.max(0, padCX(checkpoint) - W * 0.75);
  cam.x = Math.max(0, Math.min(maxCam, targetCam));

  checkCollision();
}

function checkCollision() {
  if (ship.launchCooldown > 0) { ship.launchCooldown--; return; }
  const footY = ship.y + SH / 2;
  const shipL = ship.x - SW / 2, shipR = ship.x + SW / 2;
  for (let i = 0; i <= checkpoint; i++) {
    const sy = padY(i), sx1 = padX1(i), sx2 = padX2(i);
    if (shipR < sx1 || shipL > sx2) continue;
    const catchPx = (autoLandMode && i === checkpoint) ? 30 : 1;
    if (footY >= sy - catchPx && ship.y < sy) {
      if (i === checkpoint) attemptLanding(sy, sx1, sx2);
      else if (i > lastLanded) crash('MISSED PAD');
      return;
    }
  }
  if (footY >= GROUND_Y) {
    const pad = landscape.find(f => f.type === 'fuelpad' && Math.abs(ship.x - f.x) < 10);
    if (pad) {
      if (Math.abs(ship.vy) <= MAX_LAND_VEL && normAng(ship.ang) <= MAX_LAND_ANG) landOnFuelpad();
      else crash('HARD LANDING');
    } else {
      const onWater = landscape.find(f => f.type === 'water' && ship.x >= f.x && ship.x <= f.x + f.width);
      crash(onWater ? 'SPLASHDOWN' : 'HIT GROUND');
    }
  }
}

function attemptLanding(surfY, px1, px2) {
  const effAng    = normAng(ship.ang);
  const safeSpeed = Math.abs(ship.vy) <= MAX_LAND_VEL;
  const safeAngle = effAng <= MAX_LAND_ANG;
  const onPad    = ship.x >= px1 && ship.x <= px2;
  const autoLand = autoLandMode; // checkCollision already verified overlap

  if (autoLand || (safeSpeed && safeAngle && onPad)) {
    if (autoLand) { autoLandCount++; if (autoLandCount >= 3) autoLandMode = false; }
    ship.vy = 0; ship.vx = 0; ship.y = surfY - SH / 2; ship.ang = 0;
    ship.onPad = true; ship.launchCooldown = 0;
    state = 'landed';
    lastLanded = checkpoint;
    const fuelBonus = Math.floor(ship.fuel * 0.1);
    const bull      = CANDLES[checkpoint].bull;
    const padScore  = bull ? 300 : 200;
    score += padScore + fuelBonus;
    spawnLand(ship.x, surfY);
    if (!autoLandUnlocked && lastLanded >= 2) {
      autoLandUnlocked = true;
      msg = 'FSD ENABLED  HIT F TO ENGAGE'; msgTimer = 240;
    } else if (autoLandUnlocked && autoLandCount >= 3) {
      landingsSinceFsdEmpty++;
      if (landingsSinceFsdEmpty >= 3) {
        autoLandCount = 0; landingsSinceFsdEmpty = 0;
        msg = 'FSD RECHARGED'; msgTimer = 200;
      } else {
        msg = `${bull ? 'BULL' : 'BEAR'} +${padScore + fuelBonus}`; msgTimer = 140;
      }
    } else {
      msg = `${bull ? 'BULL' : 'BEAR'} +${padScore + fuelBonus}`; msgTimer = 140;
    }
  } else {
    const reason = !onPad ? 'OFF-CENTER' : !safeAngle
      ? `ANG ${~~effAng}` : `SPD ${Math.abs(ship.vy).toFixed(1)}`;
    crash(reason);
  }
}

function landOnFuelpad() {
  ship.vy = 0; ship.vx = 0; ship.y = GROUND_Y - SH / 2; ship.ang = 0;
  ship.onPad = true; ship.launchCooldown = 0;
  state = 'refueling'; refuelTimer = 0;
  spawnLand(ship.x, GROUND_Y);
  particles = [];
}

function crash(reason) {
  spawnExplosion(ship.x, ship.y);
  if (!practiceMode) lives--;
  msg = `RUD: ${reason}`; msgTimer = 150;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state = 'crashed';
    totalFuel = 900;
    checkpoint = lastLanded + 1;
    if (lastLanded < 0) {
      spawnOnPad();
    } else {
      ship = {
        x: padCX(lastLanded), y: padY(lastLanded) - SH / 2,
        vx: 0, vy: 0, ang: 0, fuel: totalFuel,
        thrusting: false, onPad: true, launchCooldown: 0,
      };
      cam.x = Math.max(0, ship.x - W / 2);
    }
  }
}

function resumeFromLanding() {
  checkpoint++;
  if (checkpoint >= NUM_CANDLES) { state = 'win'; return; }
  state = 'play'; msg = ''; msgTimer = 0;
  ship.launchCooldown = 6;
}
