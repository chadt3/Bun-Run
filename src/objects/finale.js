// The Great Escape: bounce on the Boss Trampoline with FULL Bounce Power and burst
// up through the hatch in the roof, out into the sky!
import { drawFoam, TEXT } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

/**
 * The roof with a hatch. Works like a SpeedGate for the room (isOpen, zone, setSpeed, bump),
 * but you open it by hitting it from below with full Bounce Power.
 * def: { x (hatch centre), y (roof top), w (hatch width), minSpeed }
 */
export class RoofGate {
  constructor(scene, def) {
    const R = scene.roomDef;
    this.scene = scene;
    this.x = def.x;
    this.floorY = def.y; // confetti etc. go here
    this.minSpeed = def.minSpeed;
    this.isOpen = false;
    this.ready = false;
    this.lastBump = -1e9;
    const hw = def.w ?? 360;
    const T = 80; // roof thickness
    const y = def.y;
    this.bottom = y + T;

    // roof on both sides of the hatch (plain solids)
    const g = scene.add.graphics().setDepth(4);
    const left = def.x - hw / 2;
    const right = def.x + hw / 2;
    g.fillStyle(0x4b4b6b, 1);
    g.fillRect(0, y, left, T);
    g.fillRect(right, y, R.width - right, T);
    g.fillStyle(0x6b6b9b, 1);
    for (let bx = 0; bx < R.width; bx += 120) if (bx + 100 < left || bx > right) g.fillRect(bx + 10, y + 10, 100, 20);
    scene.addSolid(0, y, left, T);
    scene.addSolid(right, y, R.width - right, T);

    // the hatch
    this.zone = scene.add.zone(def.x, y + T / 2, hw, T);
    scene.physics.add.existing(this.zone, true);
    this.hatch = scene.add.container(def.x, y + T / 2).setDepth(5);
    const hg = scene.add.graphics();
    drawFoam(hg, -hw / 2, -T / 2, hw, T, 0xffd23f, 20);
    hg.lineStyle(8, 0xe8414b, 1);
    hg.lineBetween(-hw / 2 + 20, -T / 2 + 14, hw / 2 - 20, T / 2 - 14);
    hg.lineBetween(-hw / 2 + 20, T / 2 - 14, hw / 2 - 20, -T / 2 + 14);
    this.hatch.add(hg);
    this.label = scene.add.text(0, T / 2 + 50, `⚡${def.minSpeed}`, TEXT(44, '#ffe14d')).setOrigin(0.5);
    this.hatch.add(this.label);
    this.arrow = scene.add.text(def.x, y + T + 140, '⬆', TEXT(80, '#7dff9e')).setOrigin(0.5).setDepth(30).setVisible(false);
    scene.tweens.add({ targets: this.arrow, y: this.arrow.y - 30, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  setSpeed(speed) {
    if (!this.ready && speed >= this.minSpeed) {
      this.ready = true;
      this.label.setColor('#7dff9e');
      this.arrow.setVisible(true);
      this.scene.tweens.add({ targets: this.hatch, scale: 1.08, duration: 300, yoyo: true, repeat: -1 });
      speak('Full bounce power! Bounce up and burst through the roof!');
    }
    return false; // only bursts when you hit it
  }

  open() {
    this.isOpen = true;
    this.zone.body.enable = false;
    this.arrow.setVisible(false);
    sfx.door();
    sfx.cheer();
    this.scene.cameras.main.shake(300, 0.01);
    this.scene.confetti(this.x, this.bottom, 100);
    this.scene.tweens.killTweensOf(this.hatch);
    this.scene.tweens.add({ targets: this.hatch, y: this.hatch.y - 600, angle: 200, alpha: 0, duration: 1200, ease: 'Cubic.out' });
  }

  /** Hit from below. Full power bursts it open; otherwise a soft bonk. Returns true for "need more power". */
  bump(hotdog, now) {
    const fromBelow = hotdog.body.touching.up || hotdog.body.blocked.up;
    if (this.scene.speed >= this.minSpeed && fromBelow) {
      this.open();
      hotdog.body.setVelocityY(-1500); // keep flying, up into the sky
      speak('You escaped!');
      return false;
    }
    hotdog.body.setVelocityY(300);
    hotdog.squash.kick(6);
    this.scene.tweens.add({ targets: this.hatch, scaleY: 0.85, duration: 100, yoyo: true });
    if (now - this.lastBump < 2500) return false;
    this.lastBump = now;
    sfx.boing();
    return true;
  }
}

/** Sky, clouds and the sun above the roof, plus fireworks once you're out. */
export function setupFinale(scene, def) {
  const R = scene.roomDef;
  const roofY = R.gate.y;
  const sky = scene.add.graphics().setDepth(1);
  sky.fillGradientStyle(0x6ec8ff, 0x6ec8ff, 0xbfe8ff, 0xbfe8ff, 1);
  sky.fillRect(0, 0, R.width, roofY);
  sky.fillStyle(0xffe14d, 1);
  sky.fillCircle(R.width - 260, 120, 70);
  for (let i = 0; i < 6; i++) {
    const cx = 150 + i * (R.width / 6);
    const cy = 90 + (i % 3) * 80;
    sky.fillStyle(0xffffff, 0.95);
    sky.fillCircle(cx, cy, 40);
    sky.fillCircle(cx + 40, cy - 15, 50);
    sky.fillCircle(cx + 85, cy, 38);
  }
  const sign = scene.add.text(R.gate.x, roofY - 120, '☀️', TEXT(80)).setOrigin(0.5).setDepth(2);
  scene.tweens.add({ targets: sign, scale: 1.2, duration: 600, yoyo: true, repeat: -1 });

  let fireworkT = 0;
  return {
    update() {},
    afterFinish(dt) {
      fireworkT += dt;
      if (fireworkT > 0.35) {
        fireworkT = 0;
        const cam = scene.cameras.main;
        scene.confetti(cam.scrollX + Phaser.Math.Between(150, cam.width - 150), cam.scrollY + Phaser.Math.Between(100, 300), 40);
        sfx.pop();
      }
    },
  };
}
