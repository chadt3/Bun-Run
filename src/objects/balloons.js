// Balloon Bounce: platforms held up by balloons. Stand on one and it starts to wobble...
// then POP! Hop to the next one quickly. Popped balloons come back after a moment.
import { CFG } from '../config.js';
import { state } from '../state.js';
import { sfx } from '../audio.js';

const COLORS = [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xb47cff, 0xff8fc7];

export function setupBalloons(scene, defs) {
  const player = scene.player;
  const popMs = CFG.difficulty[state.profileId]?.balloonPopMs ?? 2000;

  const list = defs.map((d, i) => {
    const w = d.w ?? 170;
    const zone = scene.add.zone(d.x, d.y + 8, w, 16);
    scene.physics.add.existing(zone, true);
    zone.body.checkCollision.down = false;
    zone.body.checkCollision.left = false;
    zone.body.checkCollision.right = false;
    scene.physics.add.collider(player.zone, zone);

    const view = scene.add.container(d.x, d.y).setDepth(7);
    const g = scene.add.graphics();
    // strings
    g.lineStyle(3, 0xffffff, 0.8);
    for (const bx of [-w / 2 + 20, 0, w / 2 - 20]) g.lineBetween(bx, 0, bx * 0.6, -120);
    // balloons
    const n = 3;
    for (let k = 0; k < n; k++) {
      const bx = (k - 1) * 48;
      const by = -150 - (k % 2) * 26;
      const col = COLORS[(i * 2 + k) % COLORS.length];
      g.fillStyle(col, 1);
      g.fillEllipse(bx, by, 62, 74);
      g.fillTriangle(bx - 8, by + 40, bx + 8, by + 40, bx, by + 30);
      g.fillStyle(0xffffff, 0.45);
      g.fillEllipse(bx - 14, by - 14, 14, 22);
    }
    // the little platform
    g.fillStyle(0x8a5a2b, 1);
    g.fillRoundedRect(-w / 2, 0, w, 20, 8);
    g.fillStyle(0xffb03a, 1);
    g.fillRoundedRect(-w / 2, -2, w, 14, 7);
    view.add(g);
    return { ...d, w, zone, view, baseY: d.y, state: 'idle', t: 0, phase: i * 1.3 };
  });

  function pop(p) {
    p.state = 'popped';
    p.t = 0;
    p.zone.body.enable = false;
    sfx.pop();
    scene.confetti(p.x, p.view.y - 150, 30);
    scene.tweens.add({ targets: p.view, scaleX: 1.3, scaleY: 0.2, alpha: 0, duration: 160 });
  }

  function comeBack(p) {
    p.state = 'idle';
    p.t = 0;
    p.zone.body.enable = true;
    p.view.setAngle(0);
    scene.tweens.add({ targets: p.view, scaleX: 1, scaleY: 1, alpha: 1, duration: 400, ease: 'Back.out' });
  }

  let time = 0;
  return {
    update(dt) {
      time += dt;
      const b = player.body;
      for (const p of list) {
        // some balloons gently bob up and down
        if (p.bob) {
          const y = p.baseY + Math.sin(time * 1.4 + p.phase) * p.bob;
          p.zone.y = y + 8;
          p.zone.body.updateFromGameObject();
          p.view.y = y;
        }
        const on =
          p.state !== 'popped' &&
          b.touching.down &&
          Math.abs(b.bottom - p.zone.body.top) < 10 &&
          Math.abs(player.x - p.x) < p.w / 2 + 10;

        if (p.state === 'idle') {
          p.view.angle = Math.sin(time * 2 + p.phase) * 2;
          if (on) {
            p.state = 'wobbly';
            p.t = 0;
            sfx.tick();
          }
        } else if (p.state === 'wobbly') {
          p.t += dt * 1000;
          const left = popMs - p.t;
          // wobble harder and harder just before it pops
          const k = left < 800 ? 1 - left / 800 : 0.15;
          p.view.angle = Math.sin(time * 30) * 8 * k;
          p.view.scaleX = 1 + Math.sin(time * 25) * 0.05 * k;
          if (left <= 0) pop(p);
        } else if (p.state === 'popped') {
          p.t += dt * 1000;
          if (p.t > 3000) comeBack(p);
        }
      }
    },
  };
}
