// Room picker: 13 bubbles on a snaking path. 🏆 = finished, ⭐ = no wrong answers, 🔒 = not yet.
import { ROOM_ORDER, PROFILES } from '../config.js';
import { ROOMS } from '../rooms/index.js';
import { store, state, profile } from '../state.js';
import { wornToppings } from '../save.js';
import { TEXT, drawTrophy, drawStar, drawDino, shade, createHotDogView } from '../art.js';
import { sfx, unlockAudio } from '../audio.js';
import { speak } from '../speech.js';

// Two rows: left to right along the top, then back right to left (up to the roof).
function spots(W) {
  const m = 120;
  const step = (W - 2 * m) / 6;
  return ROOM_ORDER.map((_, i) => {
    const row = i < 7 ? 0 : 1;
    const col = row === 0 ? i : 13 - i;
    return { x: m + col * step, y: row === 0 ? 270 + (i % 2) * 40 : 560 - (i % 2) * 40 };
  });
}

export class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  create() {
    this.cameras.main.setBackgroundColor(0x4b3a9e);
    const p = profile();
    const W = this.scale.width;
    const SPOTS = spots(W);

    // dotted path between rooms
    const path = this.add.graphics();
    for (let i = 0; i < SPOTS.length - 1; i++) {
      const a = SPOTS[i];
      const b = SPOTS[i + 1];
      for (let t = 0.15; t < 0.9; t += 0.1) {
        path.fillStyle(0xffffff, 0.35);
        path.fillCircle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 7);
      }
    }
    // the roof you're escaping through
    const roof = this.add.graphics();
    roof.fillStyle(0x2a1f4a, 0.6);
    const fin = SPOTS[SPOTS.length - 1];
    const rx = fin.x - (SPOTS[0 + 6].x - SPOTS[0 + 5].x); // one step past the last room
    roof.fillTriangle(rx - 60, fin.y + 20, rx, fin.y - 60, rx + 60, fin.y + 20);
    this.add.text(rx, fin.y - 120, '☀', TEXT(56, '#ffe14d', { strokeThickness: 0 })).setOrigin(0.5);

    const firstOpen = ROOM_ORDER.find((id) => !p.rooms[id].done && store.isRoomUnlocked(state.profileId, id));

    ROOM_ORDER.forEach((id, i) => this.makeBubble(id, i, SPOTS[i], id === firstOpen));

    // back to profiles
    const back = this.add.container(70, 70);
    const bb = this.add.circle(0, 0, 44, 0x2a1f4a, 0.75).setStrokeStyle(4, 0xffffff, 0.8);
    const arrow = this.add.graphics();
    arrow.fillStyle(0xffffff, 1);
    arrow.fillTriangle(-24, 0, 6, -24, 6, 24);
    arrow.fillRect(4, -8, 20, 16);
    back.add([bb, arrow]);
    bb.setInteractive({ useHandCursor: true }).on('pointerup', () => this.scene.start('Title'));

    // who's playing + Bounce Power
    const prof = PROFILES[state.profileId];
    const who = createHotDogView(this, 175, 112, { scale: 0.6, toppings: wornToppings(p) });
    this.tweens.add({ targets: who.body, angle: { from: -8, to: 8 }, duration: 400, yoyo: true, repeat: -1 });
    this.add.text(215, 70, prof.name, TEXT(46)).setOrigin(0, 0.5);
    this.add.text(W - 280, 70, `⚡${Math.round(p.speed)}`, TEXT(52, '#ffe14d')).setOrigin(0.5);
  }

  makeBubble(id, i, pos, isNext) {
    const p = profile();
    const rs = p.rooms[id];
    const unlocked = store.isRoomUnlocked(state.profileId, id);
    const def = ROOMS[id];
    const c = this.add.container(pos.x, pos.y).setScale(0.7);
    const g = this.add.graphics();
    const col = unlocked ? def.theme.wall : 0x777799;
    g.fillStyle(shade(col, -30), 1);
    g.fillCircle(0, 8, 100);
    g.fillStyle(col, 1);
    g.fillCircle(0, 0, 100);
    g.fillStyle(0xffffff, 0.2);
    g.fillEllipse(-30, -55, 80, 36);
    c.add(g);
    c.add(this.drawRoomIcon(id, unlocked));
    c.add(this.add.text(0, 70, String(i + 1), TEXT(48)).setOrigin(0.5));

    if (rs.done) {
      const t = this.add.graphics();
      drawTrophy(t, 75, -70, 0.35);
      c.add(t);
    }
    if (rs.star) {
      const s = this.add.graphics();
      drawStar(s, -78, -70, 26);
      c.add(s);
    }
    if (!unlocked) {
      const lock = this.add.graphics();
      lock.fillStyle(0xffffff, 0.95);
      lock.fillRoundedRect(-34, -14, 68, 56, 10);
      lock.lineStyle(12, 0xffffff, 0.95);
      lock.beginPath();
      lock.arc(0, -16, 22, Math.PI, 0);
      lock.strokePath();
      lock.fillStyle(0x777799, 1);
      lock.fillCircle(0, 12, 8);
      c.add(lock);
    }
    if (isNext) {
      this.tweens.add({ targets: c, scale: 0.78, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const hit = this.add.circle(0, 0, 100, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    c.add(hit);
    hit.on('pointerup', () => {
      unlockAudio();
      if (!unlocked) {
        sfx.oops();
        speak('Finish the other rooms first!');
        this.tweens.add({ targets: c, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => c.setAngle(0) });
        return;
      }
      sfx.boing();
      this.scene.start('Room', { roomId: id });
    });
  }

  drawRoomIcon(id, unlocked) {
    const g = this.add.graphics();
    g.setAlpha(unlocked ? 1 : 0.35);
    if (id === 'lobby') {
      g.fillStyle(0x222244, 1);
      g.fillRoundedRect(-50, -10, 100, 12, 6);
      g.fillRect(-40, 0, 8, 26);
      g.fillRect(32, 0, 8, 26);
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(0, -40, 16);
    } else if (id === 'dino') {
      drawDino(g, -20, -6, 60, 34, 0x5fe08a, 1);
      g.setScale(0.72);
    } else if (id === 'ballpit') {
      const cols = [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xb47cff];
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 4 - (r % 2); k++) {
          g.fillStyle(cols[(r + k) % 5], 1);
          g.fillCircle(-36 + k * 24 + (r % 2) * 12, 10 - r * 20, 12);
        }
    } else if (id === 'bigtramp') {
      g.fillStyle(0x222244, 1);
      g.fillRoundedRect(-60, 10, 120, 12, 6);
      g.fillStyle(0xffffff, 0.9);
      for (let k = 0; k < 4; k++) g.fillCircle(-30 + k * 20, -10 - k * 14, 6);
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(40, -55, 14);
    } else if (id === 'dodgeball') {
      g.fillStyle(0xe8414b, 1);
      g.fillCircle(-18, -10, 30);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(30, -20, 22);
      g.fillStyle(0xe8414b, 1);
      g.fillCircle(30, -20, 14);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(30, -20, 6);
    } else if (id === 'tower') {
      g.fillStyle(0xff7a59, 1);
      g.fillRoundedRect(-50, -50, 100, 12, 6);
      g.fillRoundedRect(-50, 0, 100, 12, 6);
      g.lineStyle(4, 0xfff1c9, 1);
      for (let k = 0; k < 5; k++) g.lineBetween(-50 + k * 25, -38, -50 + k * 25, 0);
      g.lineBetween(-50, -20, 50, -20);
    } else if (id === 'zipline') {
      g.lineStyle(5, 0x3b2a5a, 1);
      g.lineBetween(-60, -50, 60, -10);
      g.fillStyle(0xffd23f, 1);
      g.fillRoundedRect(-14, -36, 40, 12, 6);
      g.fillStyle(0xff5a36, 1);
      g.fillRect(-60, 20, 120, 16);
    } else if (id === 'cannon') {
      g.fillStyle(0xe8414b, 1);
      g.fillRoundedRect(-40, -50, 60, 100, 26);
      g.setAngle(40);
      g.fillStyle(0x2a1f4a, 1);
      g.fillCircle(-10, 40, 18);
    } else if (id === 'wipeout') {
      g.fillStyle(0x4b4b6b, 1);
      g.fillRoundedRect(-8, -50, 16, 80, 6);
      g.fillStyle(0xe8414b, 1);
      g.fillRoundedRect(-60, 10, 120, 22, 11);
      g.fillStyle(0xffd23f, 1);
      g.fillCircle(60, 21, 16);
    } else if (id === 'balloons') {
      [0xff5d73, 0xffd23f, 0x3ec1ff].forEach((col, k) => {
        g.fillStyle(col, 1);
        g.fillEllipse(-36 + k * 36, -30 - (k % 2) * 14, 34, 42);
      });
      g.fillStyle(0xffb03a, 1);
      g.fillRoundedRect(-50, 20, 100, 12, 6);
    } else if (id === 'slide') {
      g.lineStyle(16, 0xff7a59, 1);
      g.beginPath();
      g.moveTo(-55, -45);
      g.lineTo(-10, -10);
      g.lineTo(10, -5);
      g.lineTo(55, 30);
      g.strokePath();
    } else if (id === 'castle') {
      g.fillStyle(0xd83a8a, 1);
      g.fillRoundedRect(-50, -20, 100, 60, 14);
      g.fillStyle(0x3ec1ff, 1);
      g.fillRoundedRect(-50, -55, 26, 40, 10);
      g.fillStyle(0xffd23f, 1);
      g.fillRoundedRect(24, -55, 26, 40, 10);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(-16, 0, 9);
      g.fillCircle(16, 0, 9);
    } else if (id === 'finale') {
      g.fillStyle(0x4b4b6b, 1);
      g.fillRect(-60, -20, 40, 14);
      g.fillRect(20, -20, 40, 14);
      g.fillStyle(0x7dff9e, 1);
      g.fillTriangle(-22, 0, 22, 0, 0, -50);
      g.fillRect(-10, 0, 20, 30);
      g.fillStyle(0x222244, 1);
      g.fillRoundedRect(-45, 34, 90, 10, 5);
    }
    return g;
  }
}
