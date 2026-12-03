// Bouncy Castle Boss: a grumpy inflatable castle blocks the way. It stomps and sends
// wobbly waves along the floor (jump over them!). Touch its 3 math panels: every right
// answer lets the air out of one tower. All 3, and the whole castle goes PFFFFT flat.
import { CFG } from '../config.js';
import { state } from '../state.js';
import { TEXT } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

const TOP_BOUNCE = 980;

export function setupCastle(scene, def) {
  const player = scene.player;
  const F = scene.roomDef.floorY;
  const { x, w, h } = def;
  const top = F - h;
  const stompMs = CFG.difficulty[state.profileId]?.castleStompMs ?? 5000;

  // --- physics: the castle body, its bouncy roof, and a net up to the ceiling behind it ---
  const solid = scene.add.zone(x + w / 2, top + h / 2 + 10, w, h - 10);
  scene.physics.add.existing(solid, true);
  scene.physics.add.collider(player.zone, solid);
  const roof = scene.add.zone(x + w / 2, top + 6, w - 20, 16);
  scene.physics.add.existing(roof, true);
  roof.body.checkCollision.down = roof.body.checkCollision.left = roof.body.checkCollision.right = false;
  scene.physics.add.collider(player.zone, roof, () => {
    if (!player.body.touching.down) return;
    player.launch(TOP_BOUNCE);
    sfx.sproing(0.6);
    squish(0.12);
    scene.addSpeed(1, player.x, player.y - 80);
  });
  const wallX = x + w - 40;
  const wall = scene.add.zone(wallX, top / 2, 60, top);
  scene.physics.add.existing(wall, true);
  scene.physics.add.collider(player.zone, wall);
  const net = scene.add.graphics().setDepth(4);
  net.fillStyle(0xffffff, 0.08);
  net.fillRect(wallX - 60, 0, 120, top);
  net.lineStyle(3, 0xffffff, 0.4);
  for (let yy = 0; yy < top; yy += 28) net.lineBetween(wallX - 60, yy, wallX + 60, yy);
  for (let xx = wallX - 60; xx <= wallX + 60; xx += 30) net.lineBetween(xx, 0, xx, top);

  // --- the castle picture (anchored at the floor so it squishes downwards) ---
  const view = scene.add.container(x + w / 2, F).setDepth(6);
  const body = scene.add.graphics();
  const bw = w;
  body.fillStyle(0xd83a8a, 1);
  body.fillRoundedRect(-bw / 2, -h, bw, h, 30);
  body.fillStyle(0xff8fc7, 1);
  body.fillRoundedRect(-bw / 2 + 12, -h + 12, bw - 24, h - 24, 24);
  // puffy stripes
  body.fillStyle(0xffffff, 0.25);
  for (let sx = -bw / 2 + 50; sx < bw / 2 - 30; sx += 70) body.fillRoundedRect(sx, -h + 30, 22, h - 60, 11);
  // battlements
  body.fillStyle(0xd83a8a, 1);
  for (let sx = -bw / 2 + 10; sx < bw / 2 - 40; sx += 80) body.fillRoundedRect(sx, -h - 34, 50, 44, 14);
  // door
  body.fillStyle(0x6a1f4a, 1);
  body.fillRoundedRect(-60, -170, 120, 170, { tl: 60, tr: 60, bl: 0, br: 0 });
  view.add(body);
  // grumpy face
  const face = scene.add.container(0, -h + 110);
  const eyes = scene.add.graphics();
  const drawEyes = (mood) => {
    eyes.clear();
    eyes.fillStyle(0xffffff, 1);
    eyes.fillCircle(-55, 0, 30);
    eyes.fillCircle(55, 0, 30);
    eyes.lineStyle(8, 0x3b2a5a, 1);
    if (mood === 'grumpy') {
      eyes.lineBetween(-90, -40, -25, -22);
      eyes.lineBetween(90, -40, 25, -22);
    } else if (mood === 'dizzy') {
      eyes.lineBetween(-70, -15, -40, 15);
      eyes.lineBetween(-70, 15, -40, -15);
      eyes.lineBetween(40, -15, 70, 15);
      eyes.lineBetween(40, 15, 70, -15);
    }
  };
  drawEyes('grumpy');
  const pupils = scene.add.graphics();
  pupils.fillStyle(0x222222, 1);
  pupils.fillCircle(-55, 4, 13);
  pupils.fillCircle(55, 4, 13);
  face.add([eyes, pupils]);
  view.add(face);

  // three towers on top: each right answer lets the air out of one
  const towers = [-bw / 2 + 60, 0, bw / 2 - 60].map((tx, i) => {
    const t = scene.add.container(tx, -h - 30);
    const tg = scene.add.graphics();
    tg.fillStyle([0x3ec1ff, 0xffd23f, 0x5fe08a][i], 1);
    tg.fillRoundedRect(-36, -150, 72, 150, 24);
    tg.fillStyle(0xffffff, 0.3);
    tg.fillRoundedRect(-22, -134, 14, 110, 7);
    tg.fillStyle(0xe8414b, 1);
    tg.fillTriangle(-46, -146, 46, -146, 0, -220);
    t.add(tg);
    view.add(t);
    scene.tweens.add({ targets: t, angle: { from: -3, to: 3 }, duration: 700 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return t;
  });

  // --- math panels ---
  const panels = def.panels.map((pd, i) => {
    const px = x + pd.dx;
    const py = F - pd.up;
    const c = scene.add.container(px, py).setDepth(8);
    const pg = scene.add.graphics();
    pg.fillStyle(0x7b5cff, 1);
    pg.fillRoundedRect(-50, -50, 100, 100, 20);
    pg.lineStyle(6, 0xffffff, 1);
    pg.strokeRoundedRect(-50, -50, 100, 100, 20);
    const q = scene.add.text(0, 0, '?', TEXT(64, '#ffe14d')).setOrigin(0.5);
    c.add([pg, q]);
    const pulse = scene.tweens.add({ targets: q, scale: 1.25, duration: 450, yoyo: true, repeat: -1 });
    const zone = scene.add.zone(px, py, 100, 100);
    scene.physics.add.existing(zone, true);
    const p = { id: pd.id, c, q, pg, zone, pulse, done: false, idx: i };
    scene.physics.add.overlap(player.zone, zone, () => tryPanel(p));
    return p;
  });

  let deflated = false;
  let stompT = stompMs * 0.6;
  let cooldownUntil = 0;
  const waves = [];

  function squish(amount) {
    scene.tweens.add({ targets: view, scaleY: 1 - amount, scaleX: 1 + amount * 0.6, duration: 120, yoyo: true, ease: 'Sine.out' });
  }

  function markPanel(p, animate) {
    p.done = true;
    p.zone.body.enable = false;
    p.pulse.stop();
    p.q.setText('⭐').setScale(1);
    p.pg.clear();
    p.pg.fillStyle(0x3ecf6e, 1);
    p.pg.fillRoundedRect(-50, -50, 100, 100, 20);
    const t = towers[p.idx];
    scene.tweens.killTweensOf(t);
    if (animate) {
      sfx.pop();
      scene.tweens.add({ targets: t, scaleY: 0.25, scaleX: 1.3, angle: 25, duration: 900, ease: 'Bounce.out' });
      squish(0.15);
    } else {
      t.setScale(1.3, 0.25).setAngle(25);
    }
  }

  function deflate(animate) {
    deflated = true;
    for (const z of [solid, roof, wall]) z.body.enable = false;
    drawEyes('dizzy');
    pupils.setVisible(false);
    for (const wv of waves) wv.g.destroy();
    waves.length = 0;
    if (animate) {
      sfx.door();
      speak('Pffffft! The castle went flat! You did it!');
      scene.confetti(x + w / 2, top, 120);
      scene.tweens.add({ targets: view, scaleY: 0.12, scaleX: 1.15, duration: 1400, ease: 'Bounce.out' });
      scene.tweens.add({ targets: net, alpha: 0, duration: 800 });
    } else {
      view.setScale(1.15, 0.12);
      net.setAlpha(0);
    }
  }

  function tryPanel(p) {
    if (p.done || deflated || scene.time.now < cooldownUntil) return;
    const ok = scene.askMath({
      onSolved: () => {
        scene.markAnswered(p.id);
        markPanel(p, true);
        scene.confetti(p.c.x, p.c.y, 50);
        if (panels.every((q) => q.done)) scene.time.delayedCall(700, () => deflate(true));
      },
      onCancel: () => {
        cooldownUntil = scene.time.now + 1500;
        scene.stepBack(-1);
      },
    });
    if (ok) cooldownUntil = scene.time.now + 1500;
  }

  // restore panels already answered (coming back after leaving the room)
  for (const p of panels) if (scene.isAnswered(p.id)) markPanel(p, false);
  if (panels.every((p) => p.done)) deflate(false);

  function stomp() {
    squish(0.2);
    scene.cameras.main.shake(180, 0.004);
    sfx.land();
    const g = scene.add.graphics().setDepth(26);
    waves.push({ g, x: x - 10, life: 0 });
    // standing on the roof during a stomp? up you go!
    if (player.body.touching.down && Math.abs(player.body.bottom - top) < 12 && player.x > x && player.x < x + w) player.launch(TOP_BOUNCE + 150);
  }

  let hinted = false;
  let time = 0;
  return {
    update(dt) {
      if (deflated) return;
      time += dt;
      // look at the hot dog
      const look = Phaser.Math.Clamp((player.x - (x + w / 2)) / 200, -1, 1);
      pupils.setPosition(look * 10, Phaser.Math.Clamp((player.y - (F - h + 110)) / 200, -1, 1) * 8);

      if (!hinted && Math.abs(player.x - x) < 500) {
        hinted = true;
        speak('Touch the question boxes!');
      }

      stompT += dt * 1000;
      if (stompT >= stompMs) {
        stompT = 0;
        stomp();
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        wv.life += dt;
        wv.x -= 380 * dt;
        const hgt = 34 + Math.sin(wv.life * 14) * 6;
        wv.g.clear();
        wv.g.fillStyle(0xff8fc7, 0.85);
        wv.g.fillEllipse(wv.x, F - hgt / 2, 70, hgt);
        wv.g.fillStyle(0xffffff, 0.6);
        wv.g.fillEllipse(wv.x - 10, F - hgt * 0.7, 24, 10);
        const b = player.body;
        if (!scene.takeover && !scene.respawning && Math.abs(player.x - wv.x) < 40 && b.bottom > F - hgt) {
          player.knock(-1);
          sfx.boing();
          wv.g.destroy();
          waves.splice(i, 1);
          continue;
        }
        if (wv.x < x - 1300) {
          wv.g.destroy();
          waves.splice(i, 1);
        }
      }
    },
  };
}
