// Foam Cube Cannon: walk into the cannon, it swings up and down, tap ⬆ to BLAST OFF across the gap.
// Every angle lands safely; aiming well grabs the bonus star on the way.
import { TEXT } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

export function setupCannon(scene, def) {
  const player = scene.player;
  const px = def.x;
  const py = def.y - 64; // pivot
  const BARREL = 96;

  // base + wheels
  const base = scene.add.graphics().setDepth(8);
  base.fillStyle(0x4b4b6b, 1);
  base.fillRoundedRect(px - 70, def.y - 50, 140, 50, 16);
  base.fillStyle(0x2a1f4a, 1);
  base.fillCircle(px - 40, def.y - 14, 26);
  base.fillCircle(px + 40, def.y - 14, 26);
  base.fillStyle(0xffd23f, 1);
  base.fillCircle(px - 40, def.y - 14, 9);
  base.fillCircle(px + 40, def.y - 14, 9);

  const barrel = scene.add.container(px, py).setDepth(27);
  const bg = scene.add.graphics();
  bg.fillStyle(0xe8414b, 1);
  bg.fillRoundedRect(-30, -40, BARREL + 30, 80, 30);
  bg.fillStyle(0xffffff, 1);
  bg.fillRect(10, -40, 16, 80);
  bg.fillRect(50, -40, 16, 80);
  bg.fillStyle(0x2a1f4a, 1);
  bg.fillEllipse(BARREL, 0, 26, 64);
  barrel.add(bg);
  barrel.setAngle(-def.aimMin);

  const go = scene.add.text(px, py - 150, '⬆', TEXT(80, '#7dff9e')).setOrigin(0.5).setDepth(30).setVisible(false);
  scene.tweens.add({ targets: go, scale: 1.25, duration: 300, yoyo: true, repeat: -1 });
  const arrow = scene.add.text(px - 40, py - 130, '⬇', TEXT(64, '#ffe14d')).setOrigin(0.5).setDepth(30);
  scene.tweens.add({ targets: arrow, y: py - 100, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

  const puff = scene.add.particles(0, 0, 'dot', {
    speed: { min: 80, max: 260 },
    lifespan: 600,
    scale: { start: 1.2, end: 0 },
    alpha: { start: 0.9, end: 0 },
    tint: [0xffffff, 0xffe98a, 0xffc2e2],
    emitting: false,
  });
  puff.setDepth(31);

  let cooldownUntil = 0;
  let hinted = false;

  function enter() {
    player.hold();
    player.view.root.setVisible(false);
    arrow.setVisible(false);
    go.setVisible(true);
    sfx.pop();
    if (!hinted) {
      hinted = true;
      speak('Tap jump to blast off!');
    }
    let t = 0;
    let angle = def.aimMin;
    scene.takeover = {
      update(dt, controls) {
        t += dt;
        // swing between the lowest and highest aim
        const k = (1 - Math.cos(t * 2.4)) / 2;
        angle = def.aimMin + (def.aimMax - def.aimMin) * k;
        barrel.setAngle(-angle);
        player.placeAt(px, py, 0, 0);
        if (controls.jumpPressed) fire(angle);
      },
      cancel() {
        player.view.root.setVisible(true);
        go.setVisible(false);
        arrow.setVisible(true);
      },
    };
  }

  function fire(angle) {
    const a = Phaser.Math.DegToRad(angle);
    const mx = px + Math.cos(a) * BARREL;
    const my = py - Math.sin(a) * BARREL;
    scene.takeover = null;
    player.view.root.setVisible(true);
    player.placeAt(mx, my);
    player.release(Math.cos(a) * def.power, -Math.sin(a) * def.power);
    player.knockUntil = player.time + 5000; // fly straight, no steering mid-blast
    player.flopUntil = player.time + 900;
    go.setVisible(false);
    puff.explode(30, mx, my);
    scene.cameras.main.shake(200, 0.006);
    sfx.splat();
    sfx.boing();
    speak('Boom!');
    scene.tweens.add({ targets: barrel, scaleX: 0.8, duration: 90, yoyo: true });
    cooldownUntil = scene.time.now + 1500;
    flying = true;
  }

  let flying = false;
  return {
    update() {
      if (flying && player.onGround) {
        flying = false;
        player.knockUntil = 0;
        arrow.setVisible(true);
      }
      if (scene.takeover || scene.respawning || flying || scene.time.now < cooldownUntil) return;
      const near = Math.abs(player.x - (px - 30)) < 50 && Math.abs(player.body.bottom - def.y) < 30;
      if (near) enter();
    },
  };
}
