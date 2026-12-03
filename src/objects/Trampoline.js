// A Power-Up Trampoline. Land on it to bounce; each bounce adds Bounce Power.
// Bounces in a row go higher and higher (the combo).
import { CFG } from '../config.js';
import { shade, TEXT } from '../art.js';

export class Trampoline {
  constructor(scene, x, groundY, w = 220, { giant = false, boss = false, color = 0x3ec1ff } = {}) {
    this.scene = scene;
    this.x = x;
    this.w = w;
    this.giant = giant || boss;
    this.boss = boss;
    const legH = boss ? 90 : giant ? 70 : 46;
    this.top = groundY - legH;
    this.combo = 0;

    const frame = scene.add.graphics().setDepth(5);
    frame.fillStyle(0x4b4b6b, 1);
    frame.fillRoundedRect(x + 14, this.top, 14, legH, 6);
    frame.fillRoundedRect(x + w - 28, this.top, 14, legH, 6);
    if (w > 260) frame.fillRoundedRect(x + w / 2 - 7, this.top, 14, legH, 6);
    // padded rim
    frame.fillStyle(shade(color, -10), 1);
    frame.fillRoundedRect(x, this.top - 10, w, 22, 11);
    frame.fillStyle(0xffd23f, 1);
    for (let px = x + 10; px < x + w - 30; px += 44) frame.fillRoundedRect(px, this.top - 8, 22, 18, 6);

    this.mat = scene.add.graphics().setDepth(6);
    this.matDip = 0;
    this.color = color;
    this.drawMat();

    // One-way: only solid from above, so you can walk "behind" it.
    this.zone = scene.add.zone(x + w / 2, this.top + 6, w - 24, 16);
    scene.physics.add.existing(this.zone, true);
    const b = this.zone.body;
    b.checkCollision.down = false;
    b.checkCollision.left = false;
    b.checkCollision.right = false;

    // Hint arrow (shown while you still need Bounce Power).
    this.arrow = scene.add.text(x + w / 2, this.top - 150, '⬇', TEXT(64, '#ffe14d')).setOrigin(0.5).setDepth(30).setVisible(false);
    scene.tweens.add({ targets: this.arrow, y: this.top - 110, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  drawMat() {
    const g = this.mat;
    const { x, w, top } = this;
    const d = this.matDip;
    g.clear();
    g.fillStyle(0x222244, 1);
    g.beginPath();
    g.moveTo(x + 8, top - 2);
    g.lineTo(x + w / 2, top - 2 + d);
    g.lineTo(x + w - 8, top - 2);
    g.lineTo(x + w - 8, top + 6);
    g.lineTo(x + w / 2, top + 6 + d);
    g.lineTo(x + 8, top + 6);
    g.closePath();
    g.fillPath();
    g.fillStyle(this.color, 0.9);
    g.fillCircle(x + w / 2, top + 1 + d * 0.9, 10);
  }

  /** Called when the hot dog lands on the mat. Returns how much Bounce Power to add. */
  bounce(hotdog, speed, holdingJump) {
    const t = CFG.trampoline;
    this.combo = Math.min(this.combo + 1, 12);
    const giantBoost = this.giant ? 1 : 0.85;
    const step = this.boss ? t.comboStep * 1.25 : this.giant ? t.comboStep : t.comboStep * 0.4;
    let v = (t.baseBounce + speed * t.bouncePerSpeed) * giantBoost + (this.combo - 1) * step;
    if (holdingJump) v += 60;
    // The finale's Boss Trampoline can go much higher than any other.
    v = Math.min(v, this.boss ? t.bossMaxBounce : t.maxBounce * (this.giant ? 1 : 0.8));
    hotdog.launch(v);

    this.matDip = 34;
    this.scene.tweens.addCounter({
      from: 34,
      to: 0,
      duration: 500,
      ease: 'Elastic.out',
      onUpdate: (tw) => {
        this.matDip = tw.getValue();
        this.drawMat();
      },
    });
    return CFG.speed.trampolineGain + (holdingJump ? CFG.speed.trampolineHeldBonus : 0);
  }

  resetCombo() {
    this.combo = 0;
  }

  setHint(on) {
    this.arrow.setVisible(on);
  }
}
