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
    g.fillStyle = C.flame0 + 'aa';
    g.fillRect(ox + 3, oy + SH - 3, 6, 4);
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

  const vyCol  = Math.abs(ship.vy)  > MAX_LAND_VEL ? C.vp1 : C.vp3;
  const angCol = Math.abs(ship.ang) > MAX_LAND_ANG  ? C.vp1 : C.vp3;
  txt(`VY ${ship.vy.toFixed(1)}`,  44,  10, vyCol,  5);
  txt(`A ${~~ship.ang}`,           104, 10, angCol, 5);
  txt(`${checkpoint+1}/${NUM_CANDLES}`, 148, 10, C.vp2, 5);

  g.font = "5px 'Press Start 2P', monospace";
  g.textAlign = 'right';
  const timeStr = formatTime(gameTimer);
  const timeW   = g.measureText(timeStr).width;
  g.fillStyle = C.vp2;
  g.fillText(timeStr, W - 2, 10);
  g.fillStyle = C.vp1;
  g.fillText(`${score}`, W - 2 - timeW - 6, 10);
  g.textAlign = 'left';

  for (let i = 0; i < lives; i++) {
    g.save();
    g.translate(~~(W - 14 - i * 9), H - 5);
    g.fillStyle = C.vp1;
    g.beginPath();
    g.moveTo(0, -4); g.lineTo(3, 3); g.lineTo(-3, 3);
    g.closePath(); g.fill();
    g.restore();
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
    g.globalAlpha = 0.85;
    txt('GOD', W / 2 - 6, H - 3, C.yellow, 4);
    g.globalAlpha = 1;
  }

  g.globalAlpha = 0.35;
  txt(dataSource === 'LIVE' ? 'LIVE TSLA' : 'SIM DATA', 2, H - 3, C.hudDim, 4);
  g.globalAlpha = 1;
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
  txt(`< ${def.label} >`, W/2, H - 22, C.yellow, 5);
  txt('TAB TO CHANGE SURFACE', W/2, H - 10, C.hudDim, 4);
  g.textAlign = 'left';
}

function drawGameOver() {
  drawEndScreenBg();
  g.textAlign = 'center';
  txt('GAME', W/2, H/2 - 30, C.vp1, 12);
  txt('OVER', W/2, H/2 - 14, C.vp2, 12);
  txt(`SCORE  ${score}`, W/2, H/2 + 8, C.vp3, 6);
  txt(`TIME   ${formatTime(gameTimer)}`, W/2, H/2 + 20, C.vp2d + 'dd', 5);
  txt('SPACE TO RETRY', W/2, H/2 + 36, C.vp4, 5);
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
  txt('SPACE TO REPLAY', W/2, H/2 + 34, C.vp4, 5);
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

  // surface selector
  const surfDef = SURFACE_DEFS[surface];
  txt('SURFACE', W/2, 144, C.vp2d + 'cc', 4);
  txt(`< ${surfDef.label} >`, W/2, 154, C.vp2, 5);
  txt('TAB TO CHANGE', W/2, 163, C.vp2d + 'cc', 4);

  const blink = Math.floor(Date.now() / 500) % 2;
  if (blink) txt('SPACE TO LAUNCH   P PRACTICE', W/2, 176, C.vp4, 4);

  g.globalAlpha = 0.4;
  txt(dataSource === 'LIVE' ? 'LIVE DATA: TSLA' : 'SIMULATED - DATA LIVE JUN 12 2026', W/2, 188, C.vp2d + 'cc', 4);
  g.globalAlpha = 1;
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
