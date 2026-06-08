// ─── DRAW UTILS ──────────────────────────────────────────────────────────────
function cls(col) { g.fillStyle = col; g.fillRect(0, 0, W, H); }
function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(~~x, ~~y, w, h); }
function hline(x1, x2, y, col) { g.fillStyle = col; g.fillRect(~~x1, ~~y, ~~x2 - ~~x1, 1); }
function vline(x, y1, y2, col) { g.fillStyle = col; g.fillRect(~~x, ~~y1, 1, ~~y2 - ~~y1); }
function txt(s, x, y, col, px = 5) {
  g.font = `${px}px 'Press Start 2P', monospace`;
  g.fillStyle = col;
  g.fillText(s, ~~x, ~~y);
}

// ─── SHIP ────────────────────────────────────────────────────────────────────
function drawShip() {
  if (state === 'crashed') return;
  const sx = ship.x - cam.x;
  g.save();
  g.translate(~~sx, ~~ship.y);
  g.rotate(ship.ang * Math.PI / 180);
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
  if (ship.thrusting) {
    const flicker = Math.sin(Date.now() * 0.028) * 0.5 + 0.5;
    const totalH  = ~~(5 + flicker * 5);
    const fx = ox + 3, fy = oy + SH - 3, fw = 6;
    // blue core at nozzle (narrow)
    g.fillStyle = '#99ddff'; g.globalAlpha = 0.8;
    g.fillRect(fx + 2, fy, 2, 2);
    // yellow band
    const yh = Math.max(1, ~~(totalH * 0.4));
    g.fillStyle = C.flame0; g.globalAlpha = 0.92;
    g.fillRect(fx, fy + 2, fw, yh);
    // orange band
    const oh = Math.max(1, ~~(totalH * 0.35));
    g.fillStyle = C.flame1; g.globalAlpha = 0.85;
    g.fillRect(fx + 1, fy + 2 + yh, fw - 2, oh);
    // red tip
    const rh = totalH - 2 - yh - oh;
    if (rh > 0) {
      g.fillStyle = C.flame2; g.globalAlpha = 0.7;
      g.fillRect(fx + 2, fy + 2 + yh + oh, fw - 4, rh);
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

// ─── HUD ─────────────────────────────────────────────────────────────────────
function drawHUD() {
  rect(0, 0, W, SKY_TOP - 1, '#00000099');
  // vaporwave accent line under HUD
  hline(0, W/3, SKY_TOP - 1, C.vp1 + '88');
  hline(W/3, 2*W/3, SKY_TOP - 1, C.vp2 + '88');
  hline(2*W/3, W, SKY_TOP - 1, C.vp3 + '88');

  const fp = Math.max(0, ship.fuel / totalFuel);
  const fW = ~~(38 * fp);
  const fC = fp > 0.5 ? C.vp4 : fp > 0.2 ? C.vp5 : C.vp1;
  rect(2, 3, 38, 8, '#110018');
  rect(2, 3, fW, 8, fC);
  if (fp < 0.25 && state === 'play' && Math.floor(Date.now() / 380) % 2) {
    g.globalAlpha = 0.95;
    g.textAlign = 'center';
    txt('LOW FUEL', W / 2, H / 2, C.vp1, 4);
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }

  const effAng = normAng(ship.ang);
  const vyCol  = Math.abs(ship.vy) > MAX_LAND_VEL ? C.vp1 : C.vp3;
  const angCol = effAng > MAX_LAND_ANG ? C.vp1 : C.vp3;
  txt(`VY ${ship.vy.toFixed(1)}`,  44,  10, vyCol,  5);
  txt(`A ${~~effAng}`,             104, 10, angCol, 5);
  txt(`${checkpoint+1}/${NUM_CANDLES}`, 148, 10, C.vp2, 5);
  g.globalAlpha = 0.45;
  txt(dataSource, 192, 10, dataSource !== 'SIM' ? C.vp4 : C.hudDim, 5);
  g.globalAlpha = 1;

  g.font = "5px 'Press Start 2P', monospace";
  g.textAlign = 'right';
  const timeStr = formatTime(gameTimer);
  const timeW   = g.measureText(timeStr).width;
  g.fillStyle = C.vp2;
  g.fillText(timeStr, W - 2, 10);
  g.fillStyle = C.vp1;
  g.fillText(`${score}`, W - 2 - timeW - 6, 10);
  g.textAlign = 'left';

  if (practiceMode) {
    g.save();
    g.translate(~~(W - 14), H - 6);
    g.fillStyle = C.vp1;
    g.fillRect(-1, -4, 3, 6); g.fillRect(0, -6, 1, 2);
    g.beginPath(); g.moveTo(-1, 0); g.lineTo(-3, 3); g.lineTo(-1, 2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(2, 0); g.lineTo(4, 3); g.lineTo(2, 2); g.closePath(); g.fill();
    g.restore();
    g.font = '7px monospace'; g.fillStyle = C.vp1; g.textAlign = 'right';
    g.fillText('∞', W - 20, H - 2);
    g.textAlign = 'left';
  } else {
    for (let i = 0; i < lives; i++) {
      g.save();
      g.translate(~~(W - 14 - i * 9), H - 6);
      g.fillStyle = C.vp1;
      g.fillRect(-1, -4, 3, 6); g.fillRect(0, -6, 1, 2);
      g.beginPath(); g.moveTo(-1, 0); g.lineTo(-3, 3); g.lineTo(-1, 2); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(2, 0); g.lineTo(4, 3); g.lineTo(2, 2); g.closePath(); g.fill();
      g.restore();
    }
  }

  if (state === 'refueling') {
    const pct = Math.min(1, refuelTimer / 120);
    g.globalAlpha = 0.9;
    g.font = "5px 'Press Start 2P', monospace";
    g.textAlign = 'center';
    g.fillStyle = C.hud;
    g.fillText(`REFUELING ${~~(pct * 100)}%`, W/2, H/2 - 4);
    g.fillStyle = '#001a10'; g.fillRect(W/2 - 30, H/2 + 2, 60, 6);
    g.fillStyle = C.green;  g.fillRect(W/2 - 30, H/2 + 2, ~~(60 * pct), 6);
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }

  if (practiceMode) {
    g.globalAlpha = 0.85;
    txt('PRACTICE', W / 2 - 14, H - 3, C.hud, 4);
    g.globalAlpha = 1;
  }
  if (godMode) {
    g.globalAlpha = Math.floor(Date.now() / 500) % 2 ? 0.9 : 0.45;
    txt('GOD', W / 2 - 6, H - 3, C.yellow, 4);
    g.globalAlpha = 1;
  }
  if (autoLandUnlocked) {
    const fsdLeft = 3 - autoLandCount;
    if (fsdLeft <= 0) {
      g.globalAlpha = 0.22;
      txt('FSD:0', 2, H - 3, C.hudDim, 4);
    } else if (autoLandMode) {
      g.globalAlpha = Math.floor(Date.now() / 500) % 2 ? 1 : 0.55;
      txt(`FSD:${fsdLeft}`, 2, H - 3, C.vp4, 4);
    } else {
      g.globalAlpha = 0.38;
      txt(`FSD:${fsdLeft}`, 2, H - 3, C.hudDim, 4);
    }
    g.globalAlpha = 1;
  }

}

// ─── MESSAGE ─────────────────────────────────────────────────────────────────
function drawMessage() {
  if (!msg || msgTimer <= 0) return;
  const alpha = Math.min(1, msgTimer / 25);
  g.font = "5px 'Press Start 2P', monospace";
  const mw = g.measureText(msg).width + 12;
  const mx = ~~(W/2 - mw/2);
  const my = ~~(H/2 - 10);
  g.globalAlpha = alpha;
  rect(mx, my, mw, 14, C.black);
  txt(msg, mx + 6, my + 9, state === 'landed' ? C.green : C.red);
  g.globalAlpha = 1;

  if (state === 'landed') {
    g.globalAlpha = alpha * 0.9;
    g.font = "5px 'Press Start 2P', monospace";
    g.fillStyle = C.hud;
    g.textAlign = 'center';
    g.fillText('THRUST TO LAUNCH', W/2, H/2 + 14);
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }
}

// ─── SCREENS ─────────────────────────────────────────────────────────────────
function drawEndScreenBg() {
  drawSky(); drawStars(); drawCelestialBodies(); drawMountains();
  // dim overlay so text reads clearly
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(0, 0, W, H);
}

function drawSurfaceSelector() {
  const def = SURFACE_DEFS[surface];
  g.textAlign = 'center';
  txt(`< ${def.label} >`, W*0.38, H - 22, C.yellow, 5);
  txt('TAB SURFACE', W*0.38, H - 10, C.hudDim, 4);
  txt(`< ${ticker} >`, W*0.62, H - 22, C.vp4, 5);
  txt('[T] TICKER', W*0.62, H - 10, C.hudDim, 4);
  g.textAlign = 'left';
}

function drawGameOver() {
  drawEndScreenBg();
  g.textAlign = 'center';

  const fadeIn = Math.min(1, gameOverAnim / 55);
  const pulse  = 0.65 + 0.35 * Math.sin(gameOverAnim * 0.055);
  g.globalAlpha = fadeIn * pulse;
  txt('GAME', W/2, H/2 - 30, C.vp1, 12);
  txt('OVER', W/2, H/2 - 14, C.vp2, 12);
  g.globalAlpha = 1;

  if (gameOverAnim > 35) {
    txt(`SCORE  ${score}`, W/2, H/2 + 8, C.vp3, 6);
    txt(`TIME   ${formatTime(gameTimer)}`, W/2, H/2 + 20, C.vp2d + 'dd', 5);
  }

  const blink    = Math.floor(Date.now() / 500) % 2;
  const blinkAlt = Math.floor(Date.now() / 1800) % 3;
  if (blink && gameOverAnim > 50) {
    if (blinkAlt === 0) txt('SPACE TO RETRY', W/2, H/2 + 36, C.vp4, 5);
    else if (blinkAlt === 1) txt('ENTER: SUBMIT SCORE', W/2, H/2 + 36, C.vp1, 4);
    else                txt('L: LEADERBOARD', W/2, H/2 + 36, C.vp3, 4);
  }
  g.textAlign = 'left';
  drawSurfaceSelector();
}

function drawWin() {
  drawEndScreenBg();
  g.textAlign = 'center';
  txt('YOU BEAT', W/2, H/2 - 28, C.vp1, 8);
  txt('THE MARKET', W/2, H/2 - 14, C.vp2, 8);
  txt(`SCORE  ${score}`, W/2, H/2 + 6, C.vp3, 6);
  txt(`TIME   ${formatTime(gameTimer)}`, W/2, H/2 + 18, C.vp2d + 'dd', 5);
  txt('ENTER: SUBMIT SCORE', W/2, H/2 + 34, C.vp4, 4);
  txt('SPACE: PLAY AGAIN',   W/2, H/2 + 44, C.vp2d + 'cc', 4);
  g.textAlign = 'left';
  drawSurfaceSelector();
}

function drawTitle() {
  cls(C.bg);
  drawStars();
  tickTitleShip();
  drawTitleShip();

  g.textAlign = 'center';
  txt('STARSHIP', W/2, 36, C.white, 10);
  txt('LANDER',   W/2, 50, C.white, 10);
  txt('SPACEX IPO TRACKER', W/2, 65, C.vp3, 5);
  txt('LAND ON EACH CANDLE TOP', W/2, 86, C.vp1, 5);
  txt('MISS ONE = RUD',          W/2, 96, C.vp1, 5);
  txt('UP THRUST   LT/RT ROTATE', W/2, 112, C.vp2, 5);
  txt('MAX VEL 0.85  ANG 12',     W/2, 122, C.vp2, 4);

  // surface + ticker selectors side by side
  const surfDef = SURFACE_DEFS[surface];
  txt('SURFACE', W*0.38, 144, C.vp2d + 'cc', 4);
  txt(`< ${surfDef.label} >`, W*0.38, 154, C.vp2, 5);
  txt('TAB', W*0.38, 163, C.vp2d + 'cc', 4);
  txt('TICKER', W*0.62, 144, C.vp4 + 'cc', 4);
  txt(`< ${ticker} >`, W*0.62, 154, C.vp4, 5);
  txt('[T]', W*0.62, 163, C.vp4 + 'cc', 4);
  if (surface !== 'earth') {
    const warnTxt = surface === 'moon' ? '! LOW GRAVITY !' : '! VERY LOW GRAVITY !';
    g.globalAlpha = Math.floor(Date.now() / 500) % 2 ? 0.9 : 0.4;
    txt(warnTxt, W/2, 172, C.vp1, 4);
    g.globalAlpha = 1;
  }

  const blink = Math.floor(Date.now() / 500) % 2;
  const blinkAlt = Math.floor(Date.now() / 2500) % 2;
  if (blink) {
    if (blinkAlt === 0) txt('SPACE TO LAUNCH   P PRACTICE', W/2, 176, C.vp4, 4);
    else                txt('L: VIEW LEADERBOARD', W/2, 176, C.vp3, 4);
  }

  txt(dataSource !== 'SIM' ? `${dataSource} DATA: ${ticker}` : 'SIMULATED DATA', W/2, 188, C.white, 4);
  g.textAlign = 'left';
}

function drawLoading() {
  cls(C.bg);
  drawStars();
  const dots = '.'.repeat(((Date.now() / 350) | 0) % 4);
  g.textAlign = 'center';
  txt(`LOADING${dots}`, W/2, H/2 - 4, C.hud, 5);
  txt('FETCHING MARKET DATA', W/2, H/2 + 10, C.hudDim, 4);
  g.textAlign = 'left';
}

// ─── NAME INPUT ──────────────────────────────────────────────────────────────
function drawNameInput() {
  drawEndScreenBg();
  g.textAlign = 'center';

  txt('YOU BEAT',   W/2, 22, C.vp1, 8);
  txt('THE MARKET', W/2, 34, C.vp2, 8);
  txt(`SCORE  ${score}`, W/2, 50, C.vp3, 5);
  txt(`TIME   ${formatTime(gameTimer)}`, W/2, 60, C.vp2d + 'cc', 4);
  txt('ENTER YOUR NAME', W/2, 76, C.vp4, 5);

  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const BOX_W = 22, BOX_H = 24, GAP = 8;
  const totalW = 3 * BOX_W + 2 * GAP;
  const startX = ~~(W / 2 - totalW / 2);
  const boxY   = 84;

  for (let i = 0; i < 3; i++) {
    const bx   = startX + i * (BOX_W + GAP);
    const isCur = i === nameCursor;
    const cur  = nameChars[i];
    const idx  = ALPHA.indexOf(cur);
    const prev = ALPHA[(idx - 1 + ALPHA.length) % ALPHA.length];
    const next = ALPHA[(idx + 1) % ALPHA.length];

    g.fillStyle = isCur ? C.vp2 + '33' : '#00000055';
    g.fillRect(bx, boxY, BOX_W, BOX_H);
    g.strokeStyle = isCur ? C.vp2 : '#ffffff22';
    g.lineWidth = 1;
    g.strokeRect(bx, boxY, BOX_W, BOX_H);

    g.globalAlpha = 0.3;
    g.font = "4px 'Press Start 2P', monospace";
    g.fillStyle = C.vp2;
    g.textAlign = 'center';
    g.fillText(prev, bx + BOX_W / 2, boxY + 4);
    g.fillText(next, bx + BOX_W / 2, boxY + BOX_H + 5);
    g.globalAlpha = 1;

    g.font = "8px 'Press Start 2P', monospace";
    g.fillStyle = isCur ? C.vp2 : C.white;
    g.fillText(cur, bx + BOX_W / 2, boxY + BOX_H - 5);

    if (isCur && Math.floor(Date.now() / 400) % 2) {
      g.fillStyle = C.vp2;
      g.fillRect(bx + 4, boxY + BOX_H - 2, BOX_W - 8, 1);
    }
  }

  g.textAlign = 'center';
  txt('UP/DN CHANGE   LT/RT MOVE', W/2, boxY + BOX_H + 14, C.hudDim, 4);
  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) txt('ENTER TO CONFIRM', W/2, boxY + BOX_H + 24, C.vp4, 4);
  g.textAlign = 'left';
}

// ─── LEADERBOARD ─────────────────────────────────────────────────────────────
function drawLeaderboard() {
  drawEndScreenBg();
  g.textAlign = 'center';
  txt('LEADERBOARD', W / 2, 16, C.vp1, 7);
  hline(8, W - 8, 21, C.vp1 + '44');

  if (leaderboardLoading) {
    const dots = '.'.repeat(((Date.now() / 350) | 0) % 4);
    txt(`LOADING${dots}`, W / 2, H / 2, C.hud, 5);
  } else if (!leaderboardData || leaderboardData.length === 0) {
    txt('NO SCORES YET', W / 2, H / 2 - 6, C.hudDim, 5);
    txt('BE THE FIRST!', W / 2, H / 2 + 8, C.vp4, 4);
  } else {
    // columns: # | NAME | SCORE | TIME | PLANET  — total ~135px, centered in 320
    const TX  = 92;
    const C0  =   0; // #
    const C1  =  10; // NAME
    const C2  =  35; // SCORE
    const C3  =  65; // TIME
    const C4  = 105; // PLANET

    g.textAlign = 'left';
    const hy = 31;
    g.font = "4px 'Press Start 2P', monospace";
    g.fillStyle = C.hudDim;
    g.fillText('#',      TX + C0, hy);
    g.fillText('NAME',   TX + C1, hy);
    g.fillText('SCORE',  TX + C2, hy);
    g.fillText('TIME',   TX + C3, hy);
    g.fillText('PLANET', TX + C4, hy);
    hline(TX - 4, TX + 135 + 4, hy + 4, C.vp2d + '55');

    leaderboardData.slice(0, 10).forEach((entry, i) => {
      const ry  = hy + 12 + i * 14;
      const col = i === 0 ? C.vp5
                : i === 1 ? '#d0d0d0'
                : i === 2 ? '#cd7f32'
                : C.white;
      g.font = "4px 'Press Start 2P', monospace";
      g.fillStyle = col;
      g.fillText(`${i + 1}`,                               TX + C0, ry);
      g.fillText(entry.name  || '???',                     TX + C1, ry);
      g.fillText(entry.score || 0,                         TX + C2, ry);
      g.fillText(formatTime(entry.time || 0),              TX + C3, ry);
      g.fillStyle = C.hudDim;
      g.fillText((entry.surface || 'earth').toUpperCase(), TX + C4, ry);
    });
    g.textAlign = 'left';
  }

  g.textAlign = 'center';
  const blink = Math.floor(Date.now() / 500) % 2;
  const backLabel = leaderboardPrev === 'gameover' ? 'SPACE: GAME OVER' : 'SPACE: TITLE';
  if (blink) txt(backLabel, W / 2, H - 8, C.vp4, 4);
  g.textAlign = 'left';
}

// ─── SCANLINES + VIGNETTE ────────────────────────────────────────────────────
function drawScanlines() {
  ctx.fillStyle = 'rgba(0,0,0,0.09)';
  for (let y = 0; y < canvas.height; y += 3) ctx.fillRect(0, y, canvas.width, 1);
  const vg = ctx.createRadialGradient(
    canvas.width/2, canvas.height/2, canvas.height*0.3,
    canvas.width/2, canvas.height/2, canvas.height*0.8
  );
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
