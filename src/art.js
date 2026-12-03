// All the art is drawn in code from simple soft shapes: no image files needed.
import { CFG } from './config.js';

export const C = CFG.colors;

export function shade(color, amount) {
  // amount > 0 lightens, < 0 darkens (percent)
  const c = Phaser.Display.Color.IntegerToColor(color);
  return amount >= 0 ? c.lighten(amount).color : c.darken(-amount).color;
}

export const TEXT = (size, color = '#ffffff', extra = {}) => ({
  fontFamily: CFG.font,
  fontSize: `${size}px`,
  fontStyle: 'bold',
  color,
  stroke: '#3b2a5a',
  strokeThickness: Math.max(4, Math.round(size / 8)),
  align: 'center',
  resolution: 2,
  ...extra,
});

/** A chunky foam block: rounded, with a light top and a dark bottom edge. */
export function drawFoam(g, x, y, w, h, color, radius = 18) {
  const r = Math.min(radius, h / 2, w / 2);
  g.fillStyle(shade(color, -25), 1);
  g.fillRoundedRect(x, y + 6, w, h - 6, r);
  g.fillStyle(color, 1);
  g.fillRoundedRect(x, y, w, h - 8, r);
  g.fillStyle(shade(color, 22), 1);
  g.fillRoundedRect(x + 8, y + 5, w - 16, Math.min(14, h / 4), Math.min(7, r));
}

/** The big floor: a stripy trampoline-park mat. */
export function drawFloor(g, x, y, w, h, color) {
  g.fillStyle(shade(color, -30), 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, Math.min(h, 40));
  const stripe = shade(color, 12);
  for (let sx = x; sx < x + w; sx += 160) {
    g.fillStyle(stripe, 1);
    g.fillRect(sx, y, 80, Math.min(h, 40));
  }
  g.fillStyle(shade(color, 30), 1);
  g.fillRect(x, y, w, 6);
}

export function drawStar(g, cx, cy, r, color = 0xffd23f, outline = 0xe0a100) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.48;
    pts.push(new Phaser.Geom.Point(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
  }
  g.fillStyle(outline, 1);
  g.fillPoints(pts.map((p) => new Phaser.Geom.Point(cx + (p.x - cx) * 1.12, cy + (p.y - cy) * 1.12)), true);
  g.fillStyle(color, 1);
  g.fillPoints(pts, true);
}

export function drawTrophy(g, cx, cy, s = 1) {
  const gold = 0xffc531;
  const dark = 0xd99a00;
  g.fillStyle(dark, 1);
  g.fillRoundedRect(cx - 50 * s, cy + 60 * s, 100 * s, 26 * s, 8 * s);
  g.fillStyle(gold, 1);
  g.fillRect(cx - 12 * s, cy + 20 * s, 24 * s, 44 * s);
  g.lineStyle(14 * s, gold, 1);
  g.strokeCircle(cx - 52 * s, cy - 30 * s, 26 * s);
  g.strokeCircle(cx + 52 * s, cy - 30 * s, 26 * s);
  g.fillStyle(gold, 1);
  g.fillRoundedRect(cx - 60 * s, cy - 80 * s, 120 * s, 110 * s, { tl: 4 * s, tr: 4 * s, bl: 56 * s, br: 56 * s });
  g.fillStyle(0xffe58a, 1);
  g.fillRoundedRect(cx - 40 * s, cy - 70 * s, 18 * s, 70 * s, 9 * s);
  drawStar(g, cx + 6 * s, cy - 32 * s, 22 * s, 0xfff3c0, dark);
}

export function drawDino(g, x, y, w, h, color, facing = 1) {
  // Drawn around a body box (x,y,w,h). Head and tail stick out; spikes on top.
  const dark = shade(color, -25);
  const hx = facing > 0 ? x + w - 60 : x - 50;
  const tx = facing > 0 ? x - 80 : x + w;
  // tail
  g.fillStyle(dark, 1);
  g.fillRoundedRect(tx, y + h - 50, 80, 50, { tl: facing > 0 ? 40 : 10, tr: facing > 0 ? 10 : 40, bl: 10, br: 10 });
  g.fillStyle(color, 1);
  g.fillRoundedRect(tx, y + h - 50, 80, 44, { tl: facing > 0 ? 40 : 10, tr: facing > 0 ? 10 : 40, bl: 10, br: 10 });
  // spikes
  g.fillStyle(0xffe066, 1);
  for (let sx = x + 30; sx < x + w - 50; sx += 46) {
    g.fillTriangle(sx, y + 2, sx + 18, y - 26, sx + 36, y + 2);
  }
  // body
  drawFoam(g, x, y, w, h, color, 34);
  // head
  drawFoam(g, hx, y - 70, 110, 78, color, 30);
  // eye + smile
  const ex = facing > 0 ? hx + 70 : hx + 40;
  g.fillStyle(0xffffff, 1);
  g.fillCircle(ex, y - 44, 12);
  g.fillStyle(0x222222, 1);
  g.fillCircle(ex + 3 * facing, y - 43, 6);
  g.lineStyle(4, 0x222222, 1);
  g.beginPath();
  g.arc(ex - 8 * facing, y - 22, 16, 0.2, Math.PI - 0.2);
  g.strokePath();
  // feet
  g.fillStyle(dark, 1);
  g.fillRoundedRect(x + 20, y + h - 14, 50, 14, 7);
  g.fillRoundedRect(x + w - 80, y + h - 14, 50, 14, 7);
}

/**
 * The hot dog hero. Returns a Container whose origin is at the feet (so squash looks right)
 * and handles for the parts that animate.
 */
export function createHotDogView(scene, x, y, { scale = 1, toppings = {} } = {}) {
  const root = scene.add.container(x, y);
  const body = scene.add.container(0, 0); // squash / tilt happens here
  root.add(body);

  // golden glow behind (the Golden Trail topping)
  const glow = scene.add.graphics();

  const legL = scene.add.graphics();
  const legR = scene.add.graphics();
  for (const [lg, lx] of [
    [legL, -13],
    [legR, 13],
  ]) {
    lg.fillStyle(C.bunDark, 1);
    lg.fillEllipse(0, 0, 22, 14);
    lg.x = lx;
    lg.y = -6;
  }

  const g = scene.add.graphics();
  // bun back (the cradle)
  g.fillStyle(C.bunDark, 1);
  g.fillRoundedRect(-32, -74, 64, 70, 30);
  g.fillStyle(C.bun, 1);
  g.fillRoundedRect(-30, -74, 60, 64, 28);
  // sausage
  g.fillStyle(C.sausageDark, 1);
  g.fillRoundedRect(-17, -104, 34, 98, 17);
  g.fillStyle(C.sausage, 1);
  g.fillRoundedRect(-17, -104, 30, 94, 15);
  g.fillStyle(0xf59a85, 1);
  g.fillRoundedRect(-11, -98, 7, 40, 4);
  // cheeks + smile
  g.fillStyle(0xff9aa8, 0.9);
  g.fillCircle(-11, -72, 5);
  g.fillCircle(11, -72, 5);
  g.lineStyle(4, 0x5a1e14, 1);
  g.beginPath();
  g.arc(0, -76, 8, 0.25, Math.PI - 0.25);
  g.strokePath();

  // toppings drawn on the sausage (between the bun lips)
  const sauce = scene.add.graphics();

  // bun front lips
  const lips = scene.add.graphics();
  lips.fillStyle(C.bunLight, 1);
  lips.fillRoundedRect(-32, -62, 17, 56, 9);
  lips.fillRoundedRect(15, -62, 17, 56, 9);
  lips.fillStyle(0xffe2b0, 1);
  lips.fillRoundedRect(-28, -58, 6, 28, 3);

  // googly eyes
  const eyes = scene.add.graphics();
  eyes.fillStyle(0x3b2a5a, 1);
  eyes.fillCircle(-10, -92, 12);
  eyes.fillCircle(10, -92, 12);
  eyes.fillStyle(0xffffff, 1);
  eyes.fillCircle(-10, -92, 10);
  eyes.fillCircle(10, -92, 10);
  const pupilL = scene.add.circle(-10, -92, 5, 0x111111);
  const pupilR = scene.add.circle(10, -92, 5, 0x111111);
  const hat = scene.add.graphics();

  const setToppings = (t = {}) => {
    drawToppings(sauce, hat, glow, t);
  };
  setToppings(toppings);

  body.add([glow, legL, legR, g, sauce, lips, eyes, pupilL, pupilR, hat]);
  root.setScale(scale);
  return { root, body, legL, legR, pupilL, pupilR, setToppings };
}

function zigzag(g, color, x0, phase) {
  g.lineStyle(6, color, 1);
  g.beginPath();
  g.moveTo(x0, -60);
  for (let i = 1; i <= 8; i++) g.lineTo(x0 + ((i + phase) % 2 ? 7 : -7), -60 + i * 6.5);
  g.strokePath();
}

/** Draw the toppings the hot dog is wearing. t = { ketchup: true, mustard: false, ... } */
export function drawToppings(sauce, hat, glow, t) {
  sauce.clear();
  hat.clear();
  glow.clear();
  if (t.golden) {
    glow.fillStyle(0xffd23f, 0.25);
    glow.fillEllipse(0, -56, 96, 136);
    glow.fillStyle(0xffe98a, 0.25);
    glow.fillEllipse(0, -56, 76, 112);
  }
  if (t.ketchup) zigzag(sauce, C.ketchup, 0, 0);
  if (t.mustard) zigzag(sauce, 0xffcf1f, 0, 1);
  if (t.relish) {
    sauce.fillStyle(0x3fa34d, 1);
    for (const [x, y] of [[-6, -50], [5, -42], [-3, -32], [6, -24], [-6, -16], [2, -56]]) sauce.fillCircle(x, y, 3.4);
  }
  if (t.onions) {
    sauce.fillStyle(0xfff8e6, 1);
    for (const [x, y] of [[4, -54], [-6, -38], [5, -28], [-4, -20]]) sauce.fillRoundedRect(x - 3.5, y - 3.5, 7, 7, 2);
  }
  if (t.sprinkles) {
    const cols = [0xff5d73, 0x3ec1ff, 0x5fe08a, 0xb47cff, 0xffffff, 0xffd23f];
    const spots = [[-7, -58, 0.4], [4, -52, -0.6], [-3, -44, 1], [6, -36, 0.2], [-6, -30, -0.8], [2, -22, 0.7], [-2, -14, -0.2], [7, -18, 1.2]];
    spots.forEach(([x, y, a], i) => {
      sauce.lineStyle(3.5, cols[i % cols.length], 1);
      sauce.lineBetween(x - Math.cos(a) * 4, y - Math.sin(a) * 4, x + Math.cos(a) * 4, y + Math.sin(a) * 4);
    });
  }
  if (t.pickle) {
    // a pickle hat, tipped to one side
    hat.fillStyle(0x2f7d32, 1);
    hat.fillEllipse(4, -112, 46, 20);
    hat.fillStyle(0x56b34a, 1);
    hat.fillEllipse(3, -114, 42, 16);
    hat.fillStyle(0x8fd47a, 1);
    for (const x of [-12, -2, 8, 17]) hat.fillCircle(x, -117, 2.5);
    hat.fillStyle(0x2f7d32, 1);
    hat.fillRect(-4, -126, 5, 6);
  }
}

/** Make little textures used by sprites and particles. Called once in Boot. */
export function makeTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const tex = (key, w, h, draw) => {
    g.clear();
    draw(g);
    g.generateTexture(key, w, h);
  };

  tex('px', 8, 8, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 8, 8);
  });
  tex('dot', 24, 24, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(12, 12, 12);
  });

  const ballColors = [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xb47cff, 0xff9f43];
  ballColors.forEach((c, i) =>
    tex(`ball${i}`, 40, 40, (g) => {
      g.fillStyle(shade(c, -20), 1);
      g.fillCircle(20, 20, 20);
      g.fillStyle(c, 1);
      g.fillCircle(19, 18, 17);
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(13, 12, 5);
    }),
  );

  tex('dodgeball', 56, 56, (g) => {
    g.fillStyle(0xb8262f, 1);
    g.fillCircle(28, 28, 28);
    g.fillStyle(0xe8414b, 1);
    g.fillCircle(27, 26, 25);
    g.lineStyle(4, 0xb8262f, 1);
    g.beginPath();
    g.arc(28, 28, 18, -0.6, 0.6);
    g.strokePath();
    g.beginPath();
    g.arc(28, 28, 18, Math.PI - 0.6, Math.PI + 0.6);
    g.strokePath();
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(18, 16, 6);
  });

  tex('star', 64, 64, (g) => drawStar(g, 32, 33, 28));
  tex('icon-ball', 56, 56, (g) => {
    g.fillStyle(0xb8262f, 1);
    g.fillCircle(28, 28, 26);
    g.fillStyle(0xe8414b, 1);
    g.fillCircle(27, 26, 23);
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(19, 17, 6);
  });
  tex('icon-dino', 64, 56, (g) => {
    g.fillStyle(0x4cc46a, 1);
    g.fillRoundedRect(6, 22, 40, 26, 12);
    g.fillRoundedRect(32, 6, 26, 22, 10);
    g.fillTriangle(0, 44, 12, 30, 14, 46);
    g.fillRect(12, 44, 8, 10);
    g.fillRect(32, 44, 8, 10);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(48, 14, 5);
    g.fillStyle(0x111111, 1);
    g.fillCircle(49, 14, 2.5);
  });
  tex('icon-star', 56, 56, (g) => drawStar(g, 28, 29, 25));
  tex('icon-hotdog', 64, 48, (g) => {
    g.fillStyle(C.bun, 1);
    g.fillRoundedRect(4, 14, 56, 28, 14);
    g.fillStyle(C.sausage, 1);
    g.fillRoundedRect(0, 10, 64, 18, 9);
    g.lineStyle(3, 0xffd23f, 1);
    g.beginPath();
    g.moveTo(8, 19);
    for (let i = 1; i < 8; i++) g.lineTo(8 + i * 7, i % 2 ? 14 : 23);
    g.strokePath();
  });

  // Soft wall panels for the background of every room.
  tex('wallpanel', 256, 512, (g) => {
    g.fillStyle(0xffffff, 0.08);
    g.fillRoundedRect(16, 40, 224, 420, 30);
    g.fillStyle(0xffffff, 0.06);
    g.fillRoundedRect(36, 60, 184, 160, 24);
    g.fillRoundedRect(36, 260, 184, 180, 24);
  });

  g.destroy();
}
