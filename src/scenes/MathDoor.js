// The math door puzzle: a picture/number question, a read-aloud button, and 3 big answers.
// Wrong answers just fade out. No penalties, ever.
import { makeQuestion, recordResult, maxLevelFor } from '../math/adaptive.js';
import { store } from '../state.js';
import { TEXT, shade } from '../art.js';
import { sfx } from '../audio.js';
import { speak, CHEERS, OOPS } from '../speech.js';
import { resetControls } from '../controls.js';

const BUTTON_COLORS = [0x3ec1ff, 0x5fe08a, 0xff8fc7];
const ICON_KEYS = { ball: 'icon-ball', dino: 'icon-dino', star: 'icon-star', hotdog: 'icon-hotdog' };
let lastKey = null;

export class MathDoorScene extends Phaser.Scene {
  constructor() {
    super('MathDoor');
  }

  init(data) {
    this.profileId = data.profileId;
    this.onDone = data.onDone;
    // Phaser re-uses this scene object for every door, so everything must be reset here.
    this.wrong = 0;
    this.locked = false;
    this.finishing = false;
  }

  /**
   * Only a real tap counts: the finger must go down AND up on the same button, after a short
   * pause. (A finger that was holding a move button when the door popped up must not answer.)
   */
  tappable(target, onTap, onPress) {
    target.setInteractive({ useHandCursor: true });
    let pressed = false;
    target.on('pointerdown', () => {
      if (this.time.now < this.readyAt) return;
      pressed = true;
      onPress && onPress(true);
    });
    target.on('pointerout', () => {
      pressed = false;
      onPress && onPress(false);
    });
    target.on('pointerup', () => {
      if (!pressed) return;
      pressed = false;
      onPress && onPress(false);
      onTap();
    });
  }

  create() {
    this.readyAt = this.time.now + 350;
    const prof = store.profile(this.profileId);
    const q = makeQuestion(this.profileId, prof.math.level, Math.random, lastKey);
    lastKey = q.key;
    this.q = q;

    const W = this.scale.width;
    this.cx = W / 2;
    this.add.rectangle(W / 2, 360, W, 720, 0x1a1330, 0.6).setInteractive(); // blocks taps behind

    const panel = this.add.container(W / 2, 360);
    this.panel = panel;
    const bg = this.add.graphics();
    bg.fillStyle(0x5a3fb0, 1);
    bg.fillRoundedRect(-560, -320, 1120, 640, 60);
    bg.fillStyle(0x7b5cff, 1);
    bg.fillRoundedRect(-545, -305, 1090, 610, 50);
    bg.fillStyle(0xffffff, 0.08);
    bg.fillRoundedRect(-520, -290, 1040, 110, 40);
    panel.add(bg);

    // read-aloud button
    const say = this.add.container(-470, -235);
    const sb = this.add.circle(0, 0, 50, 0xffd23f).setStrokeStyle(5, 0xffffff);
    say.add([sb, this.add.text(0, 2, '🔊', TEXT(48)).setOrigin(0.5)]);
    this.tappable(sb, () => {
      speak(q.speech);
      this.tweens.add({ targets: say, scale: 1.2, duration: 120, yoyo: true });
    });
    panel.add(say);

    // walk away button (small, grown-up corner)
    const close = this.add.container(490, -260);
    const cb = this.add.circle(0, 0, 36, 0x2a1f4a, 0.8).setStrokeStyle(4, 0xffffff, 0.8);
    const cx = this.add.graphics();
    cx.lineStyle(8, 0xffffff, 1);
    cx.lineBetween(-12, -12, 12, 12);
    cx.lineBetween(12, -12, -12, 12);
    close.add([cb, cx]);
    this.tappable(cb, () => !this.locked && this.finish(false));
    panel.add(close);

    // question: pictures and/or numbers
    if (q.pictures) {
      this.drawPictures(panel, q.pictures, -150);
      panel.add(this.add.text(0, 10, q.prompt, TEXT(q.kind === 'count' ? 64 : 84)).setOrigin(0.5));
    } else {
      panel.add(this.add.text(0, -110, q.prompt, TEXT(q.kind === 'times' ? 130 : 110)).setOrigin(0.5));
    }

    // 3 big answer buttons
    this.buttons = q.choices.map((n, i) => {
      const x = (i - 1) * 345;
      const b = this.add.container(x, 185);
      const g = this.add.graphics();
      const col = BUTTON_COLORS[i];
      g.fillStyle(shade(col, -30), 1);
      g.fillRoundedRect(-145, -85, 290, 180, 36);
      g.fillStyle(col, 1);
      g.fillRoundedRect(-145, -90, 290, 172, 36);
      g.fillStyle(0xffffff, 0.25);
      g.fillRoundedRect(-120, -78, 240, 30, 15);
      b.add(g);
      const label = this.add.text(0, q.choiceDots ? -22 : -4, String(n), TEXT(104)).setOrigin(0.5);
      b.add(label);
      if (q.choiceDots) b.add(this.drawDots(n, 50));
      const hit = this.add.rectangle(0, 0, 290, 180, 0xffffff, 0.001);
      this.tappable(
        hit,
        () => this.answer(i),
        (down) => b.alpha > 0.5 && b.setScale(down ? 0.94 : 1),
      );
      b.add(hit);
      b.value = n;
      b.hit = hit;
      panel.add(b);
      return b;
    });

    // keys 1 / 2 / 3 on a computer
    this.input.keyboard?.on('keydown', (e) => {
      const i = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (i !== undefined) this.answer(i);
      if (e.code === 'Escape' && !this.locked) this.finish(false);
    });

    // confetti
    this.emitter = this.add.particles(0, 0, 'px', {
      speed: { min: 300, max: 800 },
      angle: { min: 200, max: 340 },
      gravityY: 1000,
      lifespan: 1700,
      scale: { start: 1.6, end: 0.6 },
      rotate: { min: 0, max: 360 },
      tint: [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xffffff],
      emitting: false,
    });

    panel.setScale(0.5).setAlpha(0);
    this.tweens.add({ targets: panel, scale: 1, alpha: 1, duration: 380, ease: 'Back.out' });
    sfx.boing();
    this.time.delayedCall(300, () => speak(q.speech));
  }

  drawPictures(panel, pics, cy) {
    const key = ICON_KEYS[pics.icon] || 'icon-ball';
    const size = 60;
    const gap = 66;
    const groups = pics.groups;
    const perRow = groups.length === 1 && groups[0] > 10 ? 10 : 5;
    const groupW = (n) => Math.min(n, perRow) * gap;
    const plusW = groups.length > 1 ? 90 : 0;
    const total = groups.reduce((s, n) => s + groupW(n), 0) + plusW;
    let x = -total / 2;
    groups.forEach((n, gi) => {
      if (gi > 0) {
        panel.add(this.add.text(x + plusW / 2, cy, '+', TEXT(80, '#ffe14d')).setOrigin(0.5));
        x += plusW;
      }
      const rows = Math.ceil(n / perRow);
      const h = rows * gap;
      const pill = this.add.graphics();
      pill.fillStyle(gi === 0 ? 0xffffff : 0xffe14d, 0.18);
      pill.fillRoundedRect(x - 6, cy - h / 2 - 6, groupW(n) + 12, h + 12, 20);
      panel.add(pill);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / perRow);
        const c = i % perRow;
        const img = this.add.image(x + c * gap + gap / 2, cy - h / 2 + r * gap + gap / 2, key);
        img.setScale(0);
        this.tweens.add({ targets: img, scale: (size / img.width), delay: 60 * i, duration: 250, ease: 'Back.out' });
        panel.add(img);
      }
      x += groupW(n);
    });
  }

  drawDots(n, y) {
    const g = this.add.graphics();
    const perRow = 5;
    const gap = 22;
    const rows = Math.ceil(n / perRow);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / perRow);
      const c = i % perRow;
      const inRow = Math.min(perRow, n - r * perRow);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle((c - (inRow - 1) / 2) * gap, y - ((rows - 1) * gap) / 2 + r * gap, 8);
    }
    return g;
  }

  answer(i) {
    if (this.locked) return;
    const b = this.buttons[i];
    if (!b || !b.hit.input?.enabled) return;
    if (b.value === this.q.answer) {
      this.locked = true;
      sfx.cheer();
      sfx.boing();
      speak(Phaser.Utils.Array.GetRandom(CHEERS));
      this.tweens.add({ targets: b, scale: 1.2, duration: 160, yoyo: true, repeat: 1 });
      this.emitter.explode(90, this.cx + b.x, 360 + b.y);
      this.emitter.explode(60, this.cx, 200);
      const prof = store.profile(this.profileId);
      prof.math = recordResult(prof.math, this.wrong === 0, maxLevelFor(this.profileId));
      store.save();
      this.time.delayedCall(1300, () => this.finish(true));
    } else {
      this.wrong++;
      sfx.oops();
      speak(Phaser.Utils.Array.GetRandom(OOPS));
      b.hit.disableInteractive();
      this.tweens.add({ targets: b, alpha: 0.2, scale: 0.85, duration: 300 });
      this.tweens.add({ targets: this.panel, angle: { from: -2.5, to: 2.5 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => this.panel.setAngle(0) });
    }
  }

  finish(solved) {
    if (this.finishing) return;
    this.finishing = true;
    const done = this.onDone;
    const wrong = this.wrong;
    resetControls();
    this.registry.set('paused', false);
    this.scene.resume('Room');
    this.scene.stop();
    done && done(solved, wrong);
  }
}
