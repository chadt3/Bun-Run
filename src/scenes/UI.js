// HUD + big on-screen buttons for iPhone. Touch is read by polling every finger each frame,
// so holding ◀/▶ and tapping ⬆ at the same time works, and sliding between ◀ and ▶ works too.
import { CFG } from '../config.js';
import { ROOMS } from '../rooms/index.js';
import { setSource, controls } from '../controls.js';
import { profile } from '../state.js';
import { TEXT } from '../art.js';

// Touch areas are bigger than the drawn buttons, so small fingers can't miss.
function makeZones(W) {
  return {
    left: (x, y) => x < 235 && y > 400,
    right: (x, y) => x >= 235 && x < 470 && y > 400,
    jump: (x, y) => x > W - 270 && y > 360,
    grab: (x, y) => x > W - 480 && x <= W - 270 && y > 440,
  };
}

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  init(data) {
    this.roomId = data.roomId;
  }

  create() {
    const room = this.scene.get('Room');
    const W = this.scale.width;
    this.zones = makeZones(W);
    const gateMin = ROOMS[this.roomId].gate.minSpeed;

    // --- Bounce Power meter (top left) ---
    this.add.rectangle(30, 30, 380, 74, 0x2a1f4a, 0.75).setOrigin(0).setStrokeStyle(4, 0xffffff, 0.8);
    this.add.text(62, 67, '⚡', TEXT(44, '#ffe14d')).setOrigin(0.5);
    this.meterBg = this.add.rectangle(100, 67, 230, 30, 0x1a1330).setOrigin(0, 0.5);
    this.meter = this.add.rectangle(100, 67, 0, 30, 0xffe14d).setOrigin(0, 0.5);
    const gx = 100 + (230 * gateMin) / CFG.speed.max;
    this.add.rectangle(gx, 67, 6, 42, 0x7dff9e);
    this.speedText = this.add.text(372, 67, '0', TEXT(36)).setOrigin(0.5);
    this.meterGroup = [this.meterBg, this.meter, this.speedText];
    this.shownSpeed = profile().speed;

    const shake = () => this.tweens.add({ targets: this.meterGroup, x: '+=10', duration: 60, yoyo: true, repeat: 4 });
    room.events.on('need-speed', shake);
    this.events.once('shutdown', () => {
      room.events.off('need-speed', shake);
      setSource('touch', { left: false, right: false, jump: false, grab: false });
    });

    // --- home button (top right) ---
    const home = this.add.container(W - 70, 70);
    const hb = this.add.circle(0, 0, 44, 0x2a1f4a, 0.75).setStrokeStyle(4, 0xffffff, 0.8);
    const hi = this.add.graphics();
    hi.fillStyle(0xffffff, 1);
    hi.fillTriangle(-24, -2, 0, -24, 24, -2);
    hi.fillRect(-16, -4, 32, 24);
    hi.fillStyle(0x2a1f4a, 1);
    hi.fillRect(-6, 6, 12, 14);
    home.add([hb, hi]);
    hb.setInteractive({ useHandCursor: true });
    hb.on('pointerup', () => room.goHome());

    // --- touch buttons ---
    this.btn = {
      left: this.makeButton(125, 600, 88, 'left'),
      right: this.makeButton(350, 600, 88, 'right'),
      jump: this.makeButton(W - 130, 590, 105, 'jump'),
      grab: this.makeButton(W - 375, 620, 74, 'grab'),
    };
    this.btn.grab.setVisible(false);

    // first room: show what the buttons do with a bouncing hand
    if (ROOMS[this.roomId].hints) this.showHints();
  }

  makeButton(x, y, r, kind) {
    const c = this.add.container(x, y);
    const bg = this.add.circle(0, 0, r, 0xffffff, 0.28).setStrokeStyle(6, 0xffffff, 0.75);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.95);
    if (kind === 'left') g.fillTriangle(22, -36, 22, 36, -34, 0);
    if (kind === 'right') g.fillTriangle(-22, -36, -22, 36, 34, 0);
    if (kind === 'jump') {
      g.fillTriangle(-44, 14, 0, -42, 44, 14);
      g.fillRoundedRect(-16, 8, 32, 34, 6);
    }
    c.add([bg, g]);
    if (kind === 'grab') c.add(this.add.text(0, 2, '✋', TEXT(64)).setOrigin(0.5));
    c.bg = bg;
    return c;
  }

  showHints() {
    const hand = this.add.text(350, 470, '👆', TEXT(80)).setOrigin(0.5).setDepth(10);
    const steps = [
      { x: 350, y: 500 },
      { x: this.scale.width - 130, y: 480 },
    ];
    let i = 0;
    const hop = () => {
      const s = steps[i % steps.length];
      hand.setPosition(s.x, s.y + 30);
      this.tweens.add({ targets: hand, y: s.y, duration: 350, yoyo: true, repeat: 2, onComplete: () => (i++, hand.active && hop()) });
    };
    hop();
    this.time.delayedCall(9000, () => this.tweens.add({ targets: hand, alpha: 0, duration: 500, onComplete: () => hand.destroy() }));
  }

  update() {
    const paused = this.registry.get('paused');
    const showGrab = !!this.registry.get('showGrab');
    this.btn.grab.setVisible(showGrab && !paused);
    for (const k of ['left', 'right', 'jump']) this.btn[k].setVisible(!paused);
    const state = { left: false, right: false, jump: false, grab: false };
    if (!paused) {
      for (const p of this.input.manager.pointers) {
        if (!p || !p.isDown) continue;
        for (const k of Object.keys(state)) if (this.zones[k](p.x, p.y)) state[k] = true;
      }
      if (!showGrab) state.grab = false;
    }
    setSource('touch', state);
    for (const k of Object.keys(this.btn)) {
      const pressed = state[k] || (k !== 'grab' && controls[k]);
      const b = this.btn[k];
      b.setScale(pressed ? 0.9 : 1);
      b.bg.setFillStyle(0xffffff, pressed ? 0.55 : 0.28);
    }
    if (showGrab && this.registry.get('grabReady')) this.btn.grab.setScale(1 + Math.sin(this.time.now / 120) * 0.08);

    // smooth meter
    const sp = profile().speed;
    this.shownSpeed += (sp - this.shownSpeed) * 0.15;
    if (Math.abs(sp - this.shownSpeed) < 0.05) this.shownSpeed = sp;
    this.meter.width = (230 * this.shownSpeed) / CFG.speed.max;
    this.speedText.setText(String(Math.round(this.shownSpeed)));
  }
}
