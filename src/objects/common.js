// Bits shared by several rooms: soft "lava" / foam pits, and little stars to collect.
import { shade } from '../art.js';
import { sfx } from '../audio.js';

const PIT_LOOKS = {
  lava: { colors: [0xff5a36, 0xff8a3d, 0xffb03a, 0xe8414b], words: ['Splat! Foam lava! Back you go!', 'Whoops! Hot foam! Try again!', 'Boing! Back to the start!'] },
  foam: { colors: [0x9ee7ff, 0xffc2e2, 0xfff1a8, 0xc8f7c5], words: ['Whoops! Soft landing! Try again!', 'Splash! Into the foam cubes!', 'Boing! Back you go!'] },
};

/**
 * Pits full of soft foam cubes. Falling in is never a "lose": a funny splat and you're
 * back at the last checkpoint (scene.checkpoints).
 * def: [{ x, w, y (surface), kind: 'lava' | 'foam' }]
 */
export function setupSoftPits(scene, defs) {
  const R = scene.roomDef;
  const cubes = [];
  for (const d of defs) {
    const look = PIT_LOOKS[d.kind] || PIT_LOOKS.foam;
    const g = scene.add.graphics().setDepth(3);
    g.fillStyle(shade(look.colors[0], -35), 1);
    g.fillRect(d.x, d.y + 20, d.w, R.height - d.y);
    // bobbing foam cubes on top
    for (let x = d.x + 10; x < d.x + d.w - 20; x += 44) {
      const c = scene.add.rectangle(x + 20, d.y + 30 + Phaser.Math.Between(-6, 6), 42, 42, Phaser.Utils.Array.GetRandom(look.colors));
      c.setStrokeStyle(3, 0xffffff, 0.35).setAngle(Phaser.Math.Between(-15, 15)).setDepth(26);
      scene.tweens.add({ targets: c, y: c.y - Phaser.Math.Between(6, 14), angle: c.angle + Phaser.Math.Between(-10, 10), duration: Phaser.Math.Between(700, 1300), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      cubes.push(c);
    }
    const zone = scene.add.zone(d.x + d.w / 2, d.y + 60 + (R.height - d.y) / 2, d.w, R.height - d.y);
    scene.physics.add.existing(zone, true);
    scene.physics.add.overlap(scene.player.zone, zone, () => scene.splat(Phaser.Utils.Array.GetRandom(look.words)));
  }
  return { update() {} };
}

/** Little floating stars: +1 Bounce Power each. def: [{ x, y }] */
export function setupStars(scene, defs) {
  const stars = defs.map((d) => {
    const s = scene.add.image(d.x, d.y, 'star').setDepth(23).setScale(0.7);
    scene.tweens.add({ targets: s, y: d.y - 10, angle: 20, duration: 600 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { s, x: d.x, y: d.y, got: false };
  });
  return {
    update() {
      const px = scene.player.x;
      const py = scene.player.y;
      for (const st of stars) {
        if (st.got) continue;
        if (Math.abs(px - st.x) < 50 && Math.abs(py - st.y) < 70) {
          st.got = true;
          sfx.powerUp();
          scene.addSpeed(1, st.x, st.y - 30);
          scene.tweens.add({ targets: st.s, scale: 1.4, alpha: 0, duration: 400 });
        }
      }
    },
  };
}
