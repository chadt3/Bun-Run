// The hero. Physics moves one invisible box; the drawn hot dog follows it
// with springy squash, stretch, lean and googly eyes (faked wobble, no ragdoll).
import { CFG, runSpeedFor, jumpSpeedFor } from '../config.js';
import { createHotDogView } from '../art.js';
import { sfx } from '../audio.js';

const BODY_W = 44;
const BODY_H = 92;

class Spring {
  constructor(k = 300, damp = 14) {
    this.k = k;
    this.damp = damp;
    this.x = 0;
    this.v = 0;
    this.target = 0;
  }
  step(dt) {
    const a = -this.k * (this.x - this.target) - this.damp * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
  kick(v) {
    this.v += v;
  }
}

export class HotDog {
  constructor(scene, x, y, { scale = 1, toppings = {} } = {}) {
    this.scene = scene;
    this.zone = scene.add.zone(x, y, BODY_W, BODY_H);
    scene.physics.add.existing(this.zone);
    this.body = this.zone.body;
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(1000, 2300);

    this.view = createHotDogView(scene, x, y + BODY_H / 2, { scale, toppings });
    this.view.root.setDepth(25); // in front of ball-pit balls so you can always see yourself

    this.squash = new Spring(420, 13);
    this.tilt = new Spring(160, 12);
    this.eyeX = new Spring(260, 10);
    this.eyeY = new Spring(260, 10);
    this.facing = 1;
    this.idleTime = 0;
    this.walkPhase = 0;
    this.wasOnGround = false;
    this.lastGroundTime = 0;
    this.jumpBufferUntil = 0;
    this.jumpCut = false;
    this.swimming = false;
    this.flopUntil = 0;
    this.knockUntil = 0;
    this.time = 0;
    this.prevVy = 0;
  }

  get x() {
    return this.zone.x;
  }
  get y() {
    return this.zone.y;
  }
  get onGround() {
    return this.body.blocked.down || this.body.touching.down;
  }

  setToppings(t) {
    this.view.setToppings(t);
  }

  /** Something (zip line, slide, cannon) is carrying the hot dog: physics off. */
  hold() {
    this.body.enable = false;
    this.held = true;
  }

  /** Move while held. vx/vy are only used to make the wobble look right. */
  placeAt(x, y, vx = 0, vy = 0) {
    this.zone.setPosition(x, y);
    this.body.velocity.set(vx, vy);
  }

  /** Let go: physics back on, flying off with this velocity. */
  release(vx, vy) {
    this.held = false;
    this.body.enable = true;
    this.body.reset(this.zone.x, this.zone.y);
    this.body.setVelocity(vx, vy);
    this.jumpCut = true;
    this.lastGroundTime = -1e9;
  }

  /** Big bouncy launch (trampoline). */
  launch(vy) {
    this.body.setVelocityY(-vy);
    this.squash.kick(-6);
    this.jumpCut = true; // no short-hop cut on trampoline bounces
    this.lastGroundTime = -1e9;
  }

  /** Funny knock-back (dodgeball). Nothing is lost. */
  knock(dir) {
    this.body.setVelocity(320 * dir, -380);
    this.knockUntil = this.time + 450;
    this.flopUntil = this.time + 700;
    this.tilt.kick(-14 * dir);
    this.squash.kick(5);
  }

  respawn(x, y) {
    this.zone.setPosition(x, y);
    this.body.reset(x, y);
    this.squash.kick(6);
  }

  update(dt, controls, speed, env = {}) {
    const ms = dt * 1000;
    this.time += ms;
    const body = this.body;
    const onGround = this.onGround;
    const now = this.time;
    this.swimming = !!env.swimming;

    if (onGround) this.lastGroundTime = now;
    if (controls.jumpPressed) this.jumpBufferUntil = now + CFG.move.jumpBufferMs;

    // --- run ---
    let run = runSpeedFor(speed);
    if (this.swimming || env.climbing) run *= 0.6;
    const dir = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    if (dir !== 0) this.facing = dir;
    if (now > this.knockUntil) {
      const target = dir * run;
      const accel = (onGround ? 2600 : 1700) * dt;
      const vx = body.velocity.x;
      body.setVelocityX(vx < target ? Math.min(target, vx + accel) : Math.max(target, vx - accel));
    }

    // --- jump / swim ---
    let jumped = false;
    body.setAllowGravity(!env.climbing);
    if (env.climbing) {
      // On a net: hold jump to climb up, let go to slide slowly down.
      body.setGravityY(0);
      body.setVelocityY(controls.jump ? -300 : 90);
      this.jumpCut = true;
      if (controls.jump) this.walkPhase += dt * 12;
    } else if (this.swimming) {
      body.setGravityY(-CFG.gravity * 0.75);
      if (body.velocity.y > 260) body.setVelocityY(260);
      if (controls.jumpPressed) {
        body.setVelocityY(-480);
        this.squash.kick(-4);
        sfx.tick();
      }
    } else {
      body.setGravityY(0);
      const canJump = onGround || now - this.lastGroundTime < CFG.move.coyoteMs;
      if (this.jumpBufferUntil > now && canJump && now > this.knockUntil) {
        body.setVelocityY(-jumpSpeedFor(speed));
        this.jumpBufferUntil = 0;
        this.lastGroundTime = -1e9;
        this.jumpCut = false;
        this.squash.kick(-5);
        jumped = true;
        sfx.jump();
      }
      // Let go early for a little hop.
      if (!controls.jump && !this.jumpCut && body.velocity.y < -200) {
        body.setVelocityY(body.velocity.y * 0.55);
        this.jumpCut = true;
      }
    }

    // --- landing squash ---
    if (onGround && !this.wasOnGround && !jumped) {
      const fall = this.prevVy || 0;
      this.squash.kick(Math.min(9, 2 + fall / 120));
      if (fall > 300) sfx.land();
    }
    this.wasOnGround = onGround;

    // --- idle wiggle ---
    const moving = Math.abs(body.velocity.x) > 20 || !onGround;
    this.idleTime = moving ? 0 : this.idleTime + ms;

    this.animate(dt, onGround);
    this.prevVy = body.velocity.y;
    return { jumped };
  }

  animate(dt, onGround) {
    const v = this.view;
    const body = this.body;
    const vx = body.velocity.x;
    const vy = body.velocity.y;

    // stretch while flying up/down, squash on landing (spring)
    const stretch = Phaser.Math.Clamp(Math.abs(vy) / 2600, 0, 0.22);
    const s = this.squash.step(dt) * 0.035;
    const sy = Phaser.Math.Clamp(1 + stretch - s, 0.6, 1.4);
    const sx = 1 / Math.sqrt(sy);

    // lean into running; wobble
    this.tilt.target = Phaser.Math.Clamp(vx / 2200, -0.22, 0.22);
    let rot = this.tilt.step(dt);
    if (this.time < this.flopUntil) rot += Math.sin(((this.flopUntil - this.time) / 700) * Math.PI) * 1.2 * -Math.sign(vx || 1);
    if (this.idleTime > 2000) {
      const t = this.time / 1000;
      rot += Math.sin(t * 9) * 0.14;
      v.body.y = -Math.abs(Math.sin(t * 9)) * 6;
    } else {
      v.body.y = 0;
    }
    v.body.rotation = rot;
    v.body.scaleX = sx;
    v.body.scaleY = sy;

    // legs walk
    if (onGround && Math.abs(vx) > 30) {
      this.walkPhase += dt * (6 + Math.abs(vx) / 40);
      v.legL.y = -6 - Math.max(0, Math.sin(this.walkPhase)) * 8;
      v.legR.y = -6 - Math.max(0, -Math.sin(this.walkPhase)) * 8;
    } else {
      v.legL.y = v.legR.y = onGround ? -6 : -2;
    }

    // googly pupils lag behind and look where we go
    this.eyeX.target = this.facing * 3;
    this.eyeY.target = Phaser.Math.Clamp(vy / 400, -3, 4);
    if (Math.abs(vy) > 50) this.eyeY.kick(-vy * dt * 0.4);
    const ex = Phaser.Math.Clamp(this.eyeX.step(dt), -5, 5);
    const ey = Phaser.Math.Clamp(this.eyeY.step(dt), -5, 5);
    v.pupilL.setPosition(-10 + ex, -92 + ey);
    v.pupilR.setPosition(10 + ex, -92 + ey);

    // follow the physics box (feet at the bottom of the box)
    v.root.setPosition(this.zone.x, this.zone.y + BODY_H / 2);
  }
}
