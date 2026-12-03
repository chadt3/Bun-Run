// After each room: a trophy, maybe a bonus star, maybe a new topping. Then on to the next room.
import { PROFILES, TOPPINGS } from '../config.js';
import { ROOMS } from '../rooms/index.js';
import { state, profile } from '../state.js';
import { wornToppings } from '../save.js';
import { TEXT, drawTrophy, drawStar, createHotDogView } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

export class RewardScene extends Phaser.Scene {
  constructor() {
    super('Reward');
  }

  init(data) {
    this.data_ = data;
  }

  create() {
    const { roomId, star, newTopping, nextRoomId } = this.data_;
    const p = profile();
    this.cameras.main.setBackgroundColor(0x6a4bc4);
    const W = this.scale.width;
    const cx = W / 2;

    // spinning rays
    const rays = this.add.graphics({ x: cx, y: 300 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      rays.fillStyle(0xffffff, i % 2 ? 0.06 : 0.12);
      rays.slice(0, 0, 900, a, a + Math.PI / 16, false);
      rays.fillPath();
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 20000, repeat: -1 });

    const roomName = this.add.text(cx, 70, ROOMS[roomId].name, TEXT(54)).setOrigin(0.5);

    const trophy = this.add.graphics({ x: cx, y: 300 });
    drawTrophy(trophy, 0, 0, 1.6);
    trophy.setScale(0);
    this.tweens.add({ targets: trophy, scale: 1, duration: 700, ease: 'Back.out' });

    if (star) {
      const s = this.add.graphics({ x: cx + 240, y: 220 });
      drawStar(s, 0, 0, 60);
      s.setScale(0);
      this.tweens.add({ targets: s, scale: 1, angle: 360, delay: 600, duration: 800, ease: 'Back.out' });
    }

    const prof = PROFILES[state.profileId];
    const dog = createHotDogView(this, cx - 280, 470, { scale: prof.scale * 1.6, toppings: wornToppings(p) });
    this.tweens.add({ targets: dog.root, y: 400, duration: 380, yoyo: true, repeat: -1, ease: 'Quad.out' });
    this.tweens.add({ targets: dog.body, angle: { from: -10, to: 10 }, duration: 380, yoyo: true, repeat: -1 });

    let words = 'You escaped! You won a trophy!';
    if (star) words += ' And a bonus star!';
    const won = newTopping && TOPPINGS.find((t) => t.id === newTopping);
    if (won) {
      words += ` And you won ${won.name} for your hot dog!`;
      const k = this.add.text(cx - 280, 560, `${won.name}!`, TEXT(52, '#ffe14d')).setOrigin(0.5).setScale(0);
      this.tweens.add({ targets: k, scale: 1, delay: 900, duration: 500, ease: 'Back.out' });
      this.time.delayedCall(900, () => sfx.splat());
    }
    if (!nextRoomId) {
      // The very end: out through the roof!
      words = 'You did it! You bounced out through the roof! You escaped the trampoline park!';
      roomName.setVisible(false);
      const end = this.add.text(cx, 80, 'YOU ESCAPED!', TEXT(80, '#ffe14d')).setOrigin(0.5).setScale(0).setDepth(5);
      this.tweens.add({ targets: end, scale: 1, delay: 300, duration: 700, ease: 'Back.out' });
      this.tweens.add({ targets: end, angle: { from: -4, to: 4 }, delay: 1000, duration: 500, yoyo: true, repeat: -1 });
      const sun = this.add.text(cx + 330, 420, '☀️', TEXT(110)).setOrigin(0.5);
      this.tweens.add({ targets: sun, angle: 360, duration: 8000, repeat: -1 });
    }
    sfx.cheer();
    this.time.delayedCall(400, () => speak(words));

    const confetti = this.add.particles(cx, -20, 'px', {
      x: { min: -cx, max: cx },
      speedY: { min: 150, max: 350 },
      speedX: { min: -60, max: 60 },
      lifespan: 4500,
      quantity: 2,
      frequency: 60,
      scale: { start: 1.6, end: 1 },
      rotate: { min: 0, max: 360 },
      tint: [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xffffff],
    });
    this.time.delayedCall(5000, () => confetti.stop());

    // buttons: big "go" to the next room, smaller map button
    if (nextRoomId) {
      this.makeButton(W - 290, 590, 150, 0x3ecf6e, 'go', () => this.scene.start('Room', { roomId: nextRoomId }));
      this.makeButton(W - 530, 620, 70, 0x2a1f4a, 'map', () => this.scene.start('Map'));
    } else {
      this.makeButton(W - 290, 590, 110, 0x2a1f4a, 'map', () => this.scene.start('Map'));
    }
  }

  makeButton(x, y, r, color, kind, fn) {
    const c = this.add.container(x, y);
    const bg = this.add.circle(0, 0, r, color).setStrokeStyle(6, 0xffffff);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    const s = r / 100;
    if (kind === 'go') g.fillTriangle(-30 * s, -50 * s, -30 * s, 50 * s, 55 * s, 0);
    if (kind === 'map') {
      // little grid of room dots
      for (let i = 0; i < 5; i++) g.fillCircle((-50 + i * 25) * s, (i % 2 ? -14 : 14) * s, 11 * s);
    }
    c.add([bg, g]);
    if (kind === 'go') this.tweens.add({ targets: c, scale: 1.08, duration: 450, yoyo: true, repeat: -1 });
    bg.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      sfx.boing();
      fn();
    });
  }
}
