// One generic scene that builds any room from its data file in src/rooms/.
import { CFG, PROFILES, ROOM_ORDER } from '../config.js';
import { ROOMS } from '../rooms/index.js';
import { state, store, profile } from '../state.js';
import { controls, updateControls, resetControls } from '../controls.js';
import { drawFoam, drawFloor, drawDino, shade, TEXT } from '../art.js';
import { HotDog } from '../objects/HotDog.js';
import { Trampoline } from '../objects/Trampoline.js';
import { SpeedGate, MathDoor, Exit } from '../objects/Gates.js';
import { setupPushBlocks, setupBallPit, setupDodgeball, setupSecretStar } from '../objects/specials.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

export class RoomScene extends Phaser.Scene {
  constructor() {
    super('Room');
  }

  init(data) {
    this.roomId = data.roomId || 'lobby';
    this.roomDef = ROOMS[this.roomId];
    this.finished = false;
    this.wrongThisRoom = 0;
    this.walkAccum = 0;
    this.lastTrampTime = 0;
    this.doorBusy = false;
    this.doorCooldownUntil = 0;
    this.saveDirty = false;
    this.saveDirtySince = 0;
    this.specials = [];
    this.ballPit = null;
    this.lastPlayerX = undefined;
  }

  create() {
    const R = this.roomDef;
    const F = R.floorY;
    const p = profile();
    resetControls();
    this.registry.set('paused', false);
    this.registry.set('showGrab', false);
    this.registry.set('grabReady', false);

    this.physics.world.setBounds(0, 0, R.width, R.height);
    this.physics.world.setBoundsCollision(true, true, false, true);
    this.cameras.main.setBounds(0, 0, R.width, R.height);
    this.cameras.main.setBackgroundColor(R.theme.wall);

    this.drawBackground(R);

    // --- solid stuff ---
    this.solids = this.physics.add.staticGroup();
    const g = this.add.graphics().setDepth(2);
    for (const gr of R.ground) {
      const y = gr.y ?? F;
      const h = gr.h ?? R.height - y;
      drawFloor(g, gr.x, y, gr.w, h, R.theme.floor);
      this.addSolid(gr.x, y, gr.w, h);
    }
    for (const b of R.blocks || []) {
      drawFoam(g, b.x, b.y, b.w, b.h, b.color || R.theme.foam);
      this.addSolid(b.x, b.y, b.w, b.h);
    }
    for (const d of R.dinos || []) {
      const top = F - d.h;
      drawDino(g, d.x, top, d.w, d.h, d.color, 1);
      this.addSolid(d.x, top, d.w, d.h); // body
      this.addSolid(d.x + d.w - 60, top - 70, 110, 72); // head
      this.addSolid(d.x - 80, F - 50, 80, 50); // tail = a step
    }

    // --- the hero ---
    const prof = PROFILES[state.profileId];
    const startY = (R.start.y ?? F) - 50;
    this.player = new HotDog(this, R.start.x, startY, { scale: prof.scale, ketchup: p.toppings.ketchup.owned && p.toppings.ketchup.on });
    this.physics.add.collider(this.player.zone, this.solids);

    // --- trampolines ---
    this.trampolines = (R.trampolines || []).map((t) => {
      const tr = new Trampoline(this, t.x, t.y ?? F, t.w, { giant: !!t.giant, color: shade(R.theme.floor, 10) });
      this.physics.add.collider(this.player.zone, tr.zone, () => this.onTrampoline(tr));
      return tr;
    });

    // --- math doors ---
    const roomSave = p.rooms[this.roomId];
    this.doors = (R.doors || []).map((d) => {
      const door = new MathDoor(this, d.id, d.x, d.y ?? F);
      if (roomSave.doorsOpen.includes(d.id)) door.openNow(false);
      this.physics.add.collider(this.player.zone, door.zone, () => this.tryDoor(door));
      return door;
    });

    // --- Bounce Power gate + exit ---
    this.gate = new SpeedGate(this, R.gate.x, R.gate.y ?? F, R.gate.minSpeed);
    if (p.speed >= R.gate.minSpeed) {
      this.gate.isOpen = true;
      this.gate.zone.body.enable = false;
      this.gate.bars.setVisible(false);
      this.gate.label.setColor('#7dff9e');
    }
    this.physics.add.collider(this.player.zone, this.gate.zone, () => this.bumpGate());
    this.exit = new Exit(this, R.exit.x, R.exit.y ?? F);
    this.physics.add.overlap(this.player.zone, this.exit.zone, () => this.complete());

    // --- room toys ---
    if (R.pushBlocks) this.specials.push(setupPushBlocks(this, R.pushBlocks, this.player, this.solids));
    if (R.ballPit) {
      this.ballPit = setupBallPit(this, R.ballPit, this.player, this.solids);
      this.specials.push(this.ballPit);
    }
    if (R.secretStar) this.specials.push(setupSecretStar(this, R.secretStar, this.player));
    if (R.dodgeball) this.specials.push(setupDodgeball(this, R.dodgeball, this.player, this.solids, this.doors.map((d) => d.zone)));

    // --- camera ---
    const cam = this.cameras.main;
    cam.startFollow(this.player.zone, true, 0.12, 0.12, 0, 70);
    cam.setDeadzone(160, 120);

    // confetti
    this.confettiEmitter = this.add.particles(0, 0, 'px', {
      speed: { min: 250, max: 650 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 1600,
      scale: { start: 1.4, end: 0.6 },
      rotate: { min: 0, max: 360 },
      tint: [0xff5d73, 0xffd23f, 0x3ec1ff, 0x5fe08a, 0xb47cff],
      emitting: false,
    });
    this.confettiEmitter.setDepth(40);

    this.scene.launch('UI', { roomId: this.roomId });

    // room name banner
    const banner = this.add.text(this.scale.width / 2, 120, R.name, TEXT(64)).setOrigin(0.5).setScrollFactor(0).setDepth(50).setScale(0.3);
    this.tweens.add({ targets: banner, scale: 1, duration: 500, ease: 'Back.out' });
    this.tweens.add({ targets: banner, alpha: 0, delay: 2200, duration: 600, onComplete: () => banner.destroy() });
    speak(R.name + '!');

    this.events.once('shutdown', () => {
      for (const s of this.specials) s.destroy?.();
      store.save();
    });
  }

  addSolid(x, y, w, h) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.solids.add(z);
    return z;
  }

  drawBackground(R) {
    const panels = this.add.tileSprite(0, 0, R.width, R.height, 'wallpanel').setOrigin(0).setScrollFactor(0.5).setDepth(0);
    panels.setTint(shade(R.theme.wall, 40));
    // ceiling lights
    const lights = this.add.graphics().setScrollFactor(0.8).setDepth(0);
    for (let x = 100; x < R.width; x += 320) {
      lights.fillStyle(0xffffff, 0.12);
      lights.fillCircle(x, 30, 60);
      lights.fillStyle(0xfff5c0, 0.9);
      lights.fillRoundedRect(x - 40, 10, 80, 18, 9);
    }
    // a soft padded skirting along the floor
    const skirt = this.add.graphics().setDepth(1);
    skirt.fillStyle(shade(R.theme.wall, -15), 1);
    for (const gr of R.ground) skirt.fillRect(gr.x, (gr.y ?? R.floorY) - 70, gr.w, 70);
  }

  get speed() {
    return profile().speed;
  }

  addSpeed(n, x = this.player.x, y = this.player.y - 70) {
    const p = profile();
    const before = p.speed;
    p.speed = Math.min(CFG.speed.max, p.speed + n);
    if (p.speed === before) return;
    if (!this.saveDirty) {
      this.saveDirty = true;
      this.saveDirtySince = this.time.now;
    }
    const t = this.add.text(x, y, `+${n}⚡`, TEXT(n > 1 ? 40 : 30, '#ffe14d')).setOrigin(0.5).setDepth(45);
    this.tweens.add({ targets: t, y: y - 80, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    this.events.emit('speed-up', p.speed);
  }

  confetti(x, y, n = 60) {
    this.confettiEmitter.explode(n, x, y);
  }

  onTrampoline(tr) {
    const b = this.player.body;
    if (!b.touching.down) return;
    const gain = tr.bounce(this.player, this.speed, controls.jump);
    this.lastTrampTime = this.time.now;
    sfx.sproing(Math.min(1, tr.combo / 6));
    this.addSpeed(gain, this.player.x, this.player.y - 80);
  }

  tryDoor(door) {
    if (door.isOpen || this.doorBusy || this.finished || this.time.now < this.doorCooldownUntil) return;
    this.doorBusy = true;
    resetControls();
    this.registry.set('paused', true);
    this.scene.pause();
    this.scene.launch('MathDoor', {
      profileId: state.profileId,
      onDone: (solved, wrong) => {
        this.doorBusy = false;
        this.wrongThisRoom += wrong;
        if (solved) {
          door.openNow(true);
          const rs = profile().rooms[this.roomId];
          if (!rs.doorsOpen.includes(door.id)) rs.doorsOpen.push(door.id);
          store.save();
          this.time.delayedCall(200, () => this.confetti(door.x, door.zone.body.bottom - 200, 70));
        } else {
          // walked away: step back so the door doesn't pop up again straight away
          this.doorCooldownUntil = this.time.now + 1500;
          this.player.body.setVelocity(-300, -250);
          this.player.knockUntil = this.player.time + 300;
        }
      },
    });
  }

  bumpGate() {
    if (this.gate.isOpen) return;
    if (this.gate.bump(this.player, this.time.now)) {
      speak('Need more bounce power! Bounce on the trampoline!');
      this.events.emit('need-speed');
    }
  }

  complete() {
    if (this.finished) return;
    this.finished = true;
    this.player.body.setVelocity(0, -500);
    sfx.cheer();
    this.confetti(this.exit.x, this.player.y - 100, 120);

    const p = profile();
    const rs = p.rooms[this.roomId];
    const star = this.wrongThisRoom === 0;
    rs.done = true;
    rs.star = rs.star || star;
    rs.doorsOpen = []; // play again => fresh math doors
    let newKetchup = false;
    if (this.roomId === 'lobby' && !p.toppings.ketchup.owned) {
      p.toppings.ketchup.owned = true;
      p.toppings.ketchup.on = true;
      newKetchup = true;
    }
    store.save();

    const next = ROOM_ORDER[ROOM_ORDER.indexOf(this.roomId) + 1] || null;
    this.time.delayedCall(1300, () => {
      this.scene.stop('UI');
      this.scene.start('Reward', { roomId: this.roomId, star, newKetchup, nextRoomId: next });
    });
  }

  goHome() {
    store.save();
    this.scene.stop('MathDoor');
    this.scene.stop('UI');
    this.scene.start('Map');
  }

  update(time, delta) {
    if (this.finished) {
      this.player.animate(delta / 1000, false);
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    updateControls();
    const swimming = this.ballPit ? this.ballPit.isSwimming() : false;
    this.player.update(dt, controls, this.speed, { swimming });

    // walking slowly builds Bounce Power (real distance moved, so pushing a wall doesn't count)
    const moved = Math.abs(this.player.x - (this.lastPlayerX ?? this.player.x));
    this.lastPlayerX = this.player.x;
    if ((this.player.onGround || swimming) && moved > 0.5 && moved < 30) {
      this.walkAccum += moved;
      if (this.walkAccum >= CFG.speed.walkPixelsPerPoint) {
        this.walkAccum -= CFG.speed.walkPixelsPerPoint;
        this.addSpeed(1);
      }
    }

    // landing on normal ground ends a trampoline combo
    if (this.player.onGround && time - this.lastTrampTime > 200) for (const t of this.trampolines) t.resetCombo();

    // gate opens itself once you have enough Bounce Power
    if (this.gate.setSpeed(this.speed)) {
      speak('Yay! Enough bounce power! The gate is open!');
      this.confetti(this.gate.x, this.gate.floorY - 300, 50);
    }
    const needSpeed = this.speed < this.gate.minSpeed;
    for (const t of this.trampolines) t.setHint(needSpeed);

    for (const s of this.specials) s.update(dt, controls);

    // save now and then (not every frame)
    if (this.saveDirty && this.time.now - this.saveDirtySince > 1500) {
      this.saveDirty = false;
      store.save();
    }
  }
}
