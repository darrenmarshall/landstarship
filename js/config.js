// ─── CONFIG ──────────────────────────────────────────────────────────────────
const W = 320, H = 200;
const SCALE = 3;
const GRAVITY     = 0.025;
const THRUST      = 0.075;
const ROTATE_SPD  = 2.5;
const MAX_LAND_VEL = 0.85;
const MAX_LAND_ANG = 12;

// ─── PALETTE ─────────────────────────────────────────────────────────────────
const C = {
  bg:      '#020514',
  star:    '#ffffff',
  starDim: '#33336a',
  bull:    '#00cc44',
  bullDk:  '#005522',
  bullHi:  '#aaffcc',
  bear:    '#cc2200',
  bearDk:  '#550800',
  bearHi:  '#ffaaaa',
  wick:    '#556677',
  ship:    '#cccce0',
  shipDk:  '#7777aa',
  flame0:  '#ffff88',
  flame1:  '#ff8800',
  flame2:  '#ff3300',
  hud:     '#00ffcc',
  hudDim:  '#006644',
  green:   '#00ff66',
  red:     '#ff2200',
  yellow:  '#ffcc00',
  white:   '#ffffff',
  black:   '#000000',
  // vaporwave UI palette
  vp1:     '#ff71ce',  // hot pink
  vp2:     '#b967ff',  // electric purple
  vp3:     '#01cdfe',  // cyan
  vp4:     '#05ffa1',  // neon teal
  vp5:     '#fffb96',  // cream
  vp1d:    '#7a1a4a',  // dim pink
  vp2d:    '#3d1a6e',  // dim purple
  ground:  '#a08548',
  groundL: '#c4a45a',
  pad:     '#5a5a62',
  padHi:   '#8a8a94',
  padAcc:  '#c0c0cc',
};

// ─── SURFACE DEFINITIONS ─────────────────────────────────────────────────────
const SURFACE_DEFS = {
  earth: {
    label:   'EARTH',
    gravity: 0.025,
    ground:  '#a08548',
    groundL: '#c4a45a',
  },
  moon: {
    label:   'MOON',
    gravity: 0.004,
    ground:  '#707070',
    groundL: '#909090',
  },
  mars: {
    label:   'MARS',
    gravity: 0.009,
    ground:  '#7a2c0e',
    groundL: '#a03c18',
  },
};
const SURFACE_ORDER = ['earth', 'moon', 'mars'];

// ─── CANVAS ──────────────────────────────────────────────────────────────────
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const buf = document.createElement('canvas');
const g = buf.getContext('2d');

function resizeToViewport() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  buf.width     = window.innerWidth;
  buf.height    = window.innerHeight;
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resizeToViewport);
resizeToViewport();
