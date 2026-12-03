// Room-specific toys: pushable blocks, the ball pit, and the dodgeball game.
import { CFG } from '../config.js';
import { drawFoam } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

/** Dinosaur room: heavy foam blocks you can push to make a step. */
export function setupPushBlocks(scene, defs, player, solids) {
  const F = scene.roomDef.floorY;
  const blocks = defs.map((d) => {
    const zone = scene.add.zone(d.x + d.w / 2, F - d.h / 2, d.w, d.h);
    scene.physics.add.existing(zone);
    const b = zone.body;
    b.setDragX(2400);
    b.setMass(3);
    b.setMaxVelocity(170, 1200);
    b.setCollideWorldBounds(true);
    const g = scene.add.graphics().setDepth(7);
    drawFoam(g, -d.w / 2, -d.h / 2, d.w, d.h, d.color || 0xffd23f, 16);
    // a friendly "push me" arrow face
    g.fillStyle(0xffffff, 0.85);
    g.fillTriangle(-14, -16, 18, 0, -14, 16);
    scene.physics.add.collider(zone, solids);
    scene.physics.add.collider(player.zone, zone);
    return { zone, g };
  });
  return {
    update() {
      for (const { zone, g } of blocks) g.setPosition(zone.x, zone.y);
    },
  };
}

/** Ball pit: lots of real balls, and you swim when you're in it (tap jump to swim up). */
export function setupBallPit(scene, def, player, solids) {
  const { x1, x2, top, bottom, count, swimX2 } = def;
  // darker pit background
  const bg = scene.add.graphics().setDepth(1);
  bg.fillStyle(0x000000, 0.18);
  bg.fillRect(x1, top, swimX2 - x1, bottom - top);

  const balls = scene.physics.add.group();
  for (let i = 0; i < count; i++) {
    const x = Phaser.Math.Between(x1 + 22, x2 - 22);
    const y = Phaser.Math.Between(top + 40, bottom - 22);
    const ball = balls.create(x, y, `ball${i % 6}`);
    ball.setDepth(22);
    ball.body.setCircle(20);
    ball.body.setBounce(0.25);
    ball.body.setDrag(40, 0);
    ball.body.setMaxVelocity(420, 700);
    ball.body.setCollideWorldBounds(true);
  }
  scene.physics.add.collider(balls, balls);
  scene.physics.add.collider(balls, solids);
  scene.physics.add.overlap(player.zone, balls, (p, ball) => {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    ball.body.velocity.x += (dx / len) * 45 + p.body.velocity.x * 0.04;
    ball.body.velocity.y += (dy / len) * 45 + p.body.velocity.y * 0.04;
  });

  return {
    isSwimming() {
      const b = player.body;
      return b.bottom > top + 14 && player.x > x1 && player.x < swimX2;
    },
    update() {},
  };
}

/** Dodgeball room: dodge, grab, throw at 3 targets to open the wall. */
export function setupDodgeball(scene, def, player, solids, doorZones) {
  const F = scene.roomDef.floorY;
  const wallX = def.wallX;
  const st = { holding: null, wallOpen: false, invulnUntil: 0, nextSpawn: 2500, down: 0 };

  // the target wall
  const wall = scene.add.container(wallX, 0).setDepth(6);
  const wg = scene.add.graphics();
  drawFoam(wg, -30, 0, 60, F, 0x7b5cff, 20);
  wg.fillStyle(0x4b4b6b, 1);
  wg.fillRoundedRect(-60, def.cannon.y - 26, 60, 52, 20);
  wall.add(wg);
  const wallZone = scene.add.zone(wallX, F / 2, 60, F);
  scene.physics.add.existing(wallZone, true);
  scene.physics.add.collider(player.zone, wallZone);

  const targets = def.targets.map((t) => {
    const c = scene.add.container(wallX - 52, t.y).setDepth(7);
    const g = scene.add.graphics();
    [0xffffff, 0xe8414b, 0xffffff, 0xe8414b].forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillCircle(0, 0, 48 - i * 12);
    });
    g.lineStyle(4, 0x3b2a5a, 1);
    g.strokeCircle(0, 0, 48);
    c.add(g);
    const zone = scene.add.zone(wallX - 52, t.y, 96, 96);
    scene.physics.add.existing(zone, true);
    return { c, zone, up: true };
  });

  const balls = scene.physics.add.group();
  const spawn = (x, y, vx = 0, vy = 0) => {
    const b = balls.create(x, y, 'dodgeball');
    b.setDepth(21);
    b.body.setCircle(28);
    b.body.setBounce(0.65);
    b.body.setDrag(70, 0);
    b.body.setMaxVelocity(900, 1200);
    b.body.setCollideWorldBounds(true);
    b.setVelocity(vx, vy);
    b.friendlyUntil = 0;
    return b;
  };
  for (const x of def.looseBalls) spawn(x, F - 40);

  scene.physics.add.collider(balls, solids);
  scene.physics.add.collider(balls, wallZone);
  scene.physics.add.collider(balls, balls);
  for (const z of doorZones) scene.physics.add.collider(balls, z);

  // getting hit is just a funny flop
  scene.physics.add.overlap(player.zone, balls, (p, b) => {
    if (b === st.holding || b.friendlyUntil > scene.time.now || scene.time.now < st.invulnUntil) return;
    const v = Math.hypot(b.body.velocity.x, b.body.velocity.y);
    if (v < 230) return;
    st.invulnUntil = scene.time.now + 1300;
    player.knock(Math.sign(p.x - b.x) || -1);
    b.body.velocity.x *= -0.5;
    sfx.splat();
    scene.time.delayedCall(250, () => sfx.giggle());
  });

  scene.physics.add.overlap(balls, targets.map((t) => t.zone), (o1, o2) => {
    // Phaser may hand these over in either order, so work out which is the ball.
    const [b, zone] = o1.texture?.key === 'dodgeball' ? [o1, o2] : [o2, o1];
    const t = targets.find((tt) => tt.zone === zone);
    if (!t || !t.up || b.friendlyUntil < scene.time.now) return;
    t.up = false;
    zone.body.enable = false;
    st.down++;
    sfx.pop();
    sfx.boing();
    scene.confetti(t.c.x, t.c.y, 30);
    scene.tweens.add({ targets: t.c, angle: 90, y: t.c.y + 30, alpha: 0.35, duration: 500, ease: 'Bounce.out' });
    b.body.velocity.x *= -0.4;
    if (st.down >= targets.length) openWall();
    else speak(['Bonk!', 'Great throw!', 'Yes! Hit it!'][st.down % 3]);
  });

  function openWall() {
    st.wallOpen = true;
    wallZone.body.enable = false;
    sfx.cheer();
    speak('You hit them all! The wall is open!');
    scene.tweens.add({ targets: [wall, ...targets.map((t) => t.c)], y: '-=' + (F + 40), duration: 1200, ease: 'Back.in' });
  }

  function nearestBall(maxDist) {
    let best = null;
    let bd = maxDist;
    balls.getChildren().forEach((b) => {
      if (!b.active || b === st.holding) return;
      const d = Phaser.Math.Distance.Between(b.x, b.y, player.x, player.y);
      if (d < bd) {
        bd = d;
        best = b;
      }
    });
    return best;
  }

  function throwBall() {
    const b = st.holding;
    st.holding = null;
    b.body.enable = true;
    const x0 = player.x + player.facing * 30;
    const y0 = player.y - 60;
    b.body.reset(x0, y0);
    // Gentle aim help: lob toward the nearest standing target in front of you.
    const vx = 720 * player.facing;
    let vy = -320;
    const t = targets.find((tt) => tt.up && Math.sign(tt.c.x - x0) === player.facing && Math.abs(tt.c.x - x0) < 1000);
    if (t) {
      const time = Math.abs(t.c.x - x0) / Math.abs(vx);
      vy = Phaser.Math.Clamp((t.c.y - y0 - 0.5 * CFG.gravity * time * time) / time, -1000, 200);
    }
    b.setVelocity(vx, vy);
    b.friendlyUntil = scene.time.now + 1600;
    sfx.jump();
  }

  scene.registry.set('showGrab', true);

  return {
    update(dt, controls) {
      const now = scene.time.now;
      if (st.holding) {
        st.holding.setPosition(player.x + player.facing * 14, player.y - 76);
      }
      const near = !st.holding && nearestBall(110);
      scene.registry.set('grabReady', !!(near || st.holding));
      if (controls.grabPressed) {
        if (st.holding) throwBall();
        else if (near) {
          st.holding = near;
          near.body.enable = false;
          near.body.setVelocity(0, 0);
          sfx.pop();
        }
      }
      // the ball cannon keeps the room lively until the wall opens
      if (!st.wallOpen && now > st.nextSpawn) {
        st.nextSpawn = now + 3200;
        if (balls.countActive(true) < def.maxBalls) {
          spawn(def.cannon.x - 50, def.cannon.y, -Phaser.Math.Between(300, 440), -Phaser.Math.Between(80, 240));
          sfx.pop();
        }
      }
    },
    destroy() {
      scene.registry.set('showGrab', false);
      scene.registry.set('grabReady', false);
    },
  };
}

/** Secret star: a little bonus of Bounce Power. */
export function setupSecretStar(scene, def, player) {
  const star = scene.add.image(def.x, def.y, 'star').setDepth(23);
  scene.tweens.add({ targets: star, angle: 360, duration: 3000, repeat: -1 });
  scene.tweens.add({ targets: star, scale: 1.25, duration: 500, yoyo: true, repeat: -1 });
  const zone = scene.add.zone(def.x, def.y, 70, 70);
  scene.physics.add.existing(zone, true);
  let found = false;
  scene.physics.add.overlap(player.zone, zone, () => {
    if (found) return;
    found = true;
    zone.body.enable = false;
    sfx.cheer();
    speak('You found a secret star! Bonus bounce power!');
    scene.confetti(def.x, def.y, 50);
    scene.addSpeed(5, def.x, def.y - 40);
    scene.tweens.add({ targets: star, y: def.y - 200, alpha: 0, duration: 900 });
  });
  return { update() {} };
}

