// Start screen: two big profile cards. Tap one to play.
// Grown-ups: hold the gear (top right) for 3 seconds to reset progress.
import { PROFILES, ROOM_ORDER } from '../config.js';
import { store, state } from '../state.js';
import { createHotDogView, TEXT, drawTrophy, shade } from '../art.js';
import { unlockAudio, sfx } from '../audio.js';
import { speak, unlockSpeech } from '../speech.js';
import { requestPersistentStorage } from '../save.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.cameras.main.setBackgroundColor(0x6a4bc4);
    const W = this.scale.width;
    this.drawBouncyBalls();

    const title = this.add.text(W / 2, 95, 'Hot Dog Bounce Escape', TEXT(76, '#ffe14d')).setOrigin(0.5);
    this.tweens.add({ targets: title, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.makeCard('little', W / 2 - 240, 440);
    this.makeCard('big', W / 2 + 240, 440);
    this.makeGrownUpGear();
  }

  drawBouncyBalls() {
    for (let i = 0; i < 14; i++) {
      const b = this.add.image(Phaser.Math.Between(20, this.scale.width - 20), Phaser.Math.Between(600, 700), `ball${i % 6}`).setAlpha(0.5);
      this.tweens.add({
        targets: b,
        y: b.y - Phaser.Math.Between(150, 450),
        duration: Phaser.Math.Between(700, 1200),
        yoyo: true,
        repeat: -1,
        ease: 'Quad.out',
        delay: Phaser.Math.Between(0, 800),
      });
    }
  }

  makeCard(id, x, y) {
    const prof = PROFILES[id];
    const p = store.profile(id);
    const card = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(shade(prof.color, -30), 1);
    g.fillRoundedRect(-200, -210, 400, 440, 50);
    g.fillStyle(prof.color, 1);
    g.fillRoundedRect(-200, -220, 400, 430, 50);
    g.fillStyle(0xffffff, 0.25);
    g.fillRoundedRect(-170, -205, 340, 40, 20);
    card.add(g);

    const ketchupOn = p.toppings.ketchup.owned && p.toppings.ketchup.on;
    const dog = createHotDogView(this, 0, 60, { scale: prof.scale * 1.5, ketchup: ketchupOn });
    card.add(dog.root);
    this.tweens.add({ targets: dog.body, scaleY: 0.9, scaleX: 1.08, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: id === 'big' ? 200 : 0 });

    card.add(this.add.text(0, 110, prof.name, TEXT(72)).setOrigin(0.5));
    const trophies = ROOM_ORDER.filter((r) => p.rooms[r].done).length;
    const tg = this.add.graphics();
    drawTrophy(tg, -70, 172, 0.28);
    card.add(tg);
    card.add(this.add.text(-30, 172, `${trophies}`, TEXT(40)).setOrigin(0, 0.5));
    card.add(this.add.text(60, 172, `⚡${Math.round(p.speed)}`, TEXT(40, '#ffe14d')).setOrigin(0, 0.5));

    const hit = this.add.rectangle(0, -5, 400, 430, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    card.addAt(hit, 0);
    hit.on('pointerdown', () => card.setScale(0.95));
    hit.on('pointerout', () => card.setScale(1));
    hit.on('pointerup', () => {
      card.setScale(1);
      unlockAudio();
      unlockSpeech();
      requestPersistentStorage();
      sfx.boing();
      state.profileId = id;
      speak(`Hi ${prof.name}! Let's bounce!`);
      this.scene.start('Map');
    });

    // Ketchup on/off (only once you've won it).
    if (p.toppings.ketchup.owned) {
      const kb = this.add.container(150, -160);
      const kc = this.add.circle(0, 0, 38, 0xffffff, 0.9).setStrokeStyle(4, 0xc0141c);
      const bottle = this.add.graphics();
      const drawBottle = () => {
        bottle.clear();
        bottle.fillStyle(0xc0141c, p.toppings.ketchup.on ? 1 : 0.3);
        bottle.fillRoundedRect(-13, -12, 26, 34, 8);
        bottle.fillRect(-5, -24, 10, 14);
        bottle.fillStyle(0xffffff, 0.9);
        bottle.fillRoundedRect(-8, -2, 16, 10, 3);
      };
      drawBottle();
      kb.add([kc, bottle]);
      card.add(kb);
      kc.setInteractive({ useHandCursor: true }).on('pointerup', (ptr, lx, ly, ev) => {
        ev?.stopPropagation?.();
        unlockAudio();
        p.toppings.ketchup.on = !p.toppings.ketchup.on;
        store.save();
        dog.setKetchup(p.toppings.ketchup.on);
        drawBottle();
        sfx.splat();
      });
    }
  }

  makeGrownUpGear() {
    const gear = this.add.container(this.scale.width - 55, 55);
    const c = this.add.circle(0, 0, 32, 0xffffff, 0.15);
    gear.add([c, this.add.text(0, 0, '⚙', TEXT(40, '#ffffff', { strokeThickness: 0 })).setOrigin(0.5).setAlpha(0.6)]);
    const ring = this.add.graphics();
    gear.add(ring);
    c.setInteractive();
    let timer = null;
    let start = 0;
    const cancel = () => {
      if (timer) timer.remove();
      timer = null;
      ring.clear();
    };
    c.on('pointerdown', () => {
      start = this.time.now;
      timer = this.time.addEvent({
        delay: 30,
        loop: true,
        callback: () => {
          const f = Math.min(1, (this.time.now - start) / 3000);
          ring.clear();
          ring.lineStyle(6, 0xffe14d, 1);
          ring.beginPath();
          ring.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
          ring.strokePath();
          if (f >= 1) {
            cancel();
            this.showResetPanel();
          }
        },
      });
    });
    c.on('pointerup', cancel);
    c.on('pointerout', cancel);
  }

  showResetPanel() {
    const W = this.scale.width;
    const layer = this.add.container(W / 2 - 640, 0).setDepth(100);
    layer.add(this.add.rectangle(640, 360, W + 10, 720, 0x000000, 0.7).setInteractive());
    layer.add(this.add.text(640, 200, 'Grown-ups: reset progress?', TEXT(48)).setOrigin(0.5));
    const btn = (x, label, color, fn) => {
      const r = this.add.rectangle(x, 380, 300, 110, color).setStrokeStyle(5, 0xffffff).setInteractive({ useHandCursor: true });
      const t = this.add.text(x, 380, label, TEXT(38)).setOrigin(0.5);
      r.on('pointerup', fn);
      layer.add([r, t]);
    };
    btn(300, 'Reset Little', 0xd9487a, () => {
      store.resetProfile('little');
      this.scene.restart();
    });
    btn(640, 'Reset Big', 0xd9487a, () => {
      store.resetProfile('big');
      this.scene.restart();
    });
    btn(980, 'Cancel', 0x3ecf6e, () => layer.destroy());
  }
}
