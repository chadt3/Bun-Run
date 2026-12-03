// The Topping Closet: dress up your hot dog. Toppings are won by finishing rooms.
// Tap one you've won to put it on or take it off. Locked ones show which room wins them.
import { PROFILES, ROOM_ORDER, TOPPINGS } from '../config.js';
import { store } from '../state.js';
import { toppingOwned, wornToppings } from '../save.js';
import { TEXT, createHotDogView } from '../art.js';
import { sfx, unlockAudio } from '../audio.js';
import { speak } from '../speech.js';

export class ToppingsScene extends Phaser.Scene {
  constructor() {
    super('Toppings');
  }

  init(data) {
    this.profileId = data.profileId || 'little';
  }

  create() {
    const W = this.scale.width;
    const prof = PROFILES[this.profileId];
    const p = store.profile(this.profileId);
    this.cameras.main.setBackgroundColor(0x4b3a9e);

    // big hot dog wearing what's switched on
    const stage = this.add.graphics();
    stage.fillStyle(0x2a1f4a, 0.5);
    stage.fillEllipse(250, 600, 320, 60);
    const dog = createHotDogView(this, 250, 590, { scale: prof.scale * 2.2, toppings: wornToppings(p) });
    this.tweens.add({ targets: dog.body, scaleY: 0.92, scaleX: 1.06, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(250, 90, prof.name, TEXT(56)).setOrigin(0.5);

    // grid of toppings: 4 + 3
    const left = 520;
    const cols = 4;
    const step = Math.min(200, (W - left - 60) / cols);
    TOPPINGS.forEach((t, i) => {
      const x = left + (i % cols) * step + step / 2;
      const y = 230 + Math.floor(i / cols) * 250;
      this.makeSlot(t, x, y, p, dog);
    });

    // back
    const back = this.add.container(70, 70);
    const bb = this.add.circle(0, 0, 44, 0x2a1f4a, 0.75).setStrokeStyle(4, 0xffffff, 0.8);
    const arrow = this.add.graphics();
    arrow.fillStyle(0xffffff, 1);
    arrow.fillTriangle(-24, 0, 6, -24, 6, 24);
    arrow.fillRect(4, -8, 20, 16);
    back.add([bb, arrow]);
    bb.setInteractive({ useHandCursor: true }).on('pointerup', () => {
      sfx.boing();
      this.scene.start('Title');
    });
  }

  makeSlot(t, x, y, p, dog) {
    const owned = toppingOwned(p, t.id);
    const c = this.add.container(x, y);
    const ring = this.add.graphics();
    const draw = () => {
      ring.clear();
      const on = owned && p.toppings[t.id].on;
      ring.fillStyle(owned ? 0xffffff : 0x777799, owned ? 0.95 : 0.6);
      ring.fillCircle(0, 0, 80);
      ring.lineStyle(10, on ? 0x3ecf6e : 0x2a1f4a, on ? 1 : 0.3);
      ring.strokeCircle(0, 0, 80);
    };
    draw();
    c.add(ring);

    // a little hot dog wearing just this topping
    const mini = createHotDogView(this, 0, 50, { scale: 0.75, toppings: { [t.id]: true } });
    mini.root.setAlpha(owned ? 1 : 0.25);
    c.add(mini.root);

    const check = this.add.text(55, -55, '✔', TEXT(44, '#3ecf6e')).setOrigin(0.5);
    c.add(check);
    check.setVisible(owned && p.toppings[t.id].on);

    if (owned) {
      c.add(this.add.text(0, 115, t.name, TEXT(30)).setOrigin(0.5));
    } else {
      // padlock + the room number that wins it
      const lock = this.add.graphics();
      lock.fillStyle(0xffffff, 0.95);
      lock.fillRoundedRect(-26, -14, 52, 42, 8);
      lock.lineStyle(9, 0xffffff, 0.95);
      lock.beginPath();
      lock.arc(0, -14, 17, Math.PI, 0);
      lock.strokePath();
      c.add(lock);
      c.add(this.add.text(0, 115, `${ROOM_ORDER.indexOf(t.room) + 1}`, TEXT(40)).setOrigin(0.5));
    }

    const hit = this.add.circle(0, 0, 80, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    c.add(hit);
    hit.on('pointerup', () => {
      unlockAudio();
      if (!owned) {
        sfx.oops();
        speak(`Finish room ${ROOM_ORDER.indexOf(t.room) + 1} to win this!`);
        this.tweens.add({ targets: c, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => c.setAngle(0) });
        return;
      }
      p.toppings[t.id].on = !p.toppings[t.id].on;
      store.save();
      draw();
      check.setVisible(p.toppings[t.id].on);
      dog.setToppings(wornToppings(p));
      if (p.toppings[t.id].on) {
        sfx.splat();
        speak(t.name + '!');
      } else sfx.pop();
      this.tweens.add({ targets: c, scale: 1.12, duration: 100, yoyo: true });
    });
  }
}
