// Things that block the way: the Bounce Power gate, math doors, and the exit.
import { shade, drawFoam, TEXT } from '../art.js';
import { sfx } from '../audio.js';

/** A soft safety net from the top of a gate/door up to the ceiling (explains why you can't jump over). */
function drawNet(g, x, w, topY, bottomY) {
  if (bottomY - topY < 10) return;
  g.fillStyle(0xffffff, 0.08);
  g.fillRect(x, topY, w, bottomY - topY);
  g.lineStyle(2, 0xffffff, 0.35);
  for (let yy = topY; yy < bottomY; yy += 28) g.lineBetween(x, yy, x + w, yy);
  for (let xx = x; xx <= x + w; xx += 28) g.lineBetween(xx, topY, xx, bottomY);
}

function solidWall(scene, cx, top, bottom, w = 64) {
  const zone = scene.add.zone(cx, (top + bottom) / 2, w, bottom - top);
  scene.physics.add.existing(zone, true);
  return zone;
}

export class SpeedGate {
  constructor(scene, x, floorY, minSpeed, ceilingY = 0) {
    this.scene = scene;
    this.x = x;
    this.floorY = floorY;
    this.minSpeed = minSpeed;
    this.isOpen = false;
    const archTop = floorY - 300;
    this.zone = solidWall(scene, x, ceilingY, floorY);

    const g = scene.add.graphics().setDepth(4);
    drawNet(g, x - 80, 160, ceilingY, archTop);
    drawFoam(g, x - 95, archTop, 40, 300, 0xff7a59, 14);
    drawFoam(g, x + 55, archTop, 40, 300, 0xff7a59, 14);
    drawFoam(g, x - 110, archTop - 40, 220, 56, 0xffb03a, 24);

    // bars that lift when you have enough Bounce Power
    this.bars = scene.add.graphics().setDepth(3);
    this.bars.fillStyle(0x7b5cff, 1);
    for (let bx = x - 50; bx <= x + 40; bx += 30) this.bars.fillRoundedRect(bx, archTop + 16, 16, 284, 8);

    // sign: ⚡ number + meter
    this.label = scene.add.text(x, archTop - 14, `⚡${minSpeed}`, TEXT(40, '#ffe14d')).setOrigin(0.5).setDepth(8);
    this.meterBg = scene.add.rectangle(x, archTop - 70, 170, 22, 0x2a1f4a).setDepth(8).setStrokeStyle(4, 0xffffff);
    this.meter = scene.add.rectangle(x - 83, archTop - 70, 0, 14, 0xffe14d).setOrigin(0, 0.5).setDepth(9);
    this.lastBump = -1e9;
  }

  setSpeed(speed) {
    const f = Math.min(1, speed / this.minSpeed);
    this.meter.width = 166 * f;
    this.meter.fillColor = f >= 1 ? 0x3ecf6e : 0xffe14d;
    if (!this.isOpen && speed >= this.minSpeed) {
      this.open();
      return true;
    }
    return false;
  }

  open() {
    this.isOpen = true;
    this.zone.body.enable = false;
    this.label.setColor('#7dff9e');
    sfx.door();
    this.scene.tweens.add({ targets: this.bars, y: -260, alpha: 0.2, duration: 700, ease: 'Back.in' });
  }

  /** Gently bounce the hot dog back if Bounce Power is too low. Returns true if it just bumped. */
  bump(hotdog, now) {
    hotdog.body.setVelocity(-380, -320);
    hotdog.knockUntil = hotdog.time + 300;
    hotdog.squash.kick(6);
    this.scene.tweens.add({ targets: [this.label], scale: 1.4, duration: 160, yoyo: true });
    if (now - this.lastBump < 2500) return false;
    this.lastBump = now;
    sfx.boing();
    return true;
  }
}

export class MathDoor {
  constructor(scene, id, x, floorY, color = 0x9b6bff, ceilingY = 0) {
    this.scene = scene;
    this.id = id;
    this.x = x;
    this.isOpen = false;
    this.zone = solidWall(scene, x, ceilingY, floorY, 70);

    const frame = scene.add.graphics().setDepth(4);
    const top = floorY - 250;
    drawNet(frame, x - 80, 160, ceilingY, top);
    drawFoam(frame, x - 90, top - 10, 180, 40, 0xffb03a, 20);
    drawFoam(frame, x - 90, top, 26, 250, 0xffb03a, 12);
    drawFoam(frame, x + 64, top, 26, 250, 0xffb03a, 12);

    this.door = scene.add.container(x, floorY).setDepth(5);
    const d = scene.add.graphics();
    d.fillStyle(shade(color, -25), 1);
    d.fillRoundedRect(-64, -230, 128, 230, { tl: 60, tr: 60, bl: 6, br: 6 });
    d.fillStyle(color, 1);
    d.fillRoundedRect(-60, -226, 120, 220, { tl: 56, tr: 56, bl: 6, br: 6 });
    d.fillStyle(0xffffff, 0.18);
    d.fillRoundedRect(-44, -200, 22, 150, 11);
    d.fillStyle(0xffd23f, 1);
    d.fillCircle(38, -100, 9);
    // friendly face
    d.fillStyle(0xffffff, 1);
    d.fillCircle(-18, -150, 13);
    d.fillCircle(18, -150, 13);
    d.fillStyle(0x222222, 1);
    d.fillCircle(-16, -148, 6);
    d.fillCircle(20, -148, 6);
    d.lineStyle(5, 0x222222, 1);
    d.beginPath();
    d.arc(0, -126, 14, 0.3, Math.PI - 0.3);
    d.strokePath();
    const q = scene.add.text(0, -60, '?', TEXT(64, '#ffe14d')).setOrigin(0.5);
    this.door.add([d, q]);
    this.idleTween = scene.tweens.add({ targets: q, scale: 1.2, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  openNow(animate = true) {
    if (this.isOpen) return;
    this.isOpen = true;
    this.zone.body.enable = false;
    this.idleTween.stop();
    if (animate) {
      sfx.door();
      this.scene.tweens.add({ targets: this.door, y: this.door.y - 240, alpha: 0, duration: 800, ease: 'Back.in' });
    } else {
      this.door.setVisible(false);
    }
  }

  wobble() {
    this.scene.tweens.add({ targets: this.door, angle: { from: -6, to: 6 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => this.door.setAngle(0) });
  }
}

export class Exit {
  constructor(scene, x, floorY) {
    this.x = x;
    const g = scene.add.graphics().setDepth(3);
    g.fillStyle(0x2e8b57, 1);
    g.fillRoundedRect(x - 80, floorY - 260, 160, 260, { tl: 80, tr: 80, bl: 0, br: 0 });
    g.fillStyle(0x7dff9e, 1);
    g.fillRoundedRect(x - 64, floorY - 244, 128, 244, { tl: 64, tr: 64, bl: 0, br: 0 });
    g.fillStyle(0xffffff, 0.5);
    g.fillRoundedRect(x - 46, floorY - 220, 20, 160, 10);
    // flag
    g.fillStyle(0x4b4b6b, 1);
    g.fillRect(x + 90, floorY - 330, 10, 330);
    const flag = scene.add.graphics().setDepth(3);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        flag.fillStyle((r + c) % 2 ? 0x222222 : 0xffffff, 1);
        flag.fillRect(c * 20, r * 20, 20, 20);
      }
    flag.setPosition(x + 100, floorY - 330);
    scene.tweens.add({ targets: flag, scaleX: 0.85, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.arrow = scene.add.text(x, floorY - 300, '➜', TEXT(70, '#7dff9e')).setOrigin(0.5).setDepth(8);
    scene.tweens.add({ targets: this.arrow, x: x + 20, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.zone = scene.add.zone(x, floorY - 100, 60, 200);
    scene.physics.add.existing(this.zone, true);
  }
}

/** The finale's exit: up through the roof into the sky. */
export class RoofExit {
  constructor(scene, def, width) {
    this.x = def.x;
    this.zone = scene.add.zone(width / 2, def.y / 2, width, def.y);
    scene.physics.add.existing(this.zone, true);
  }
}
