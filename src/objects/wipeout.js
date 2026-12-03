// Wipeout Sweeper: a big foam arm spins around a post. Seen from the side it swings past
// the hot dog at leg height: jump over it! A hit is just a funny boing backwards.
// It spins a little faster every lap ("Big" gets a faster sweeper).
import { CFG } from '../config.js';
import { state } from '../state.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

const D = 110; // how far in front of the post the hot dog's path is

export function setupWipeout(scene, defs) {
  const player = scene.player;
  const spin = CFG.difficulty[state.profileId]?.wipeoutSpin ?? 1;
  let hinted = false;

  const sweepers = defs.map((d, i) => {
    const floorY = d.floorY ?? scene.roomDef.floorY;
    const armY = floorY - (d.h ?? 46);
    // post + base
    const post = scene.add.graphics().setDepth(4);
    post.fillStyle(0x4b4b6b, 1);
    post.fillRoundedRect(d.x - 22, armY - 120, 44, floorY - armY + 120, 14);
    post.fillStyle(0xffd23f, 1);
    post.fillCircle(d.x, armY - 120, 30);
    post.fillStyle(0xe8414b, 1);
    post.fillEllipse(d.x, floorY - 6, 160, 30);
    return {
      ...d,
      floorY,
      armY,
      theta: (d.phase ?? i * 1.7) % (Math.PI * 2),
      omega: (d.speed ?? 1.6) * spin,
      laps: 0,
      back: scene.add.graphics().setDepth(3),
      front: scene.add.graphics().setDepth(27),
      prevCross: null,
      hitUntil: 0,
    };
  });

  function draw(s) {
    s.back.clear();
    s.front.clear();
    const c = Math.cos(s.theta);
    const sn = Math.sin(s.theta);
    const tipX = s.x + s.len * c;
    const g = sn > 0 ? s.front : s.back; // in front of the hot dog when coming towards us
    const thick = 30 + sn * 8;
    g.fillStyle(sn > 0 ? 0xe8414b : 0xa8323a, 1);
    const x0 = Math.min(s.x, tipX);
    g.fillRoundedRect(x0, s.armY - thick / 2, Math.abs(tipX - s.x) + 1, thick, thick / 2);
    g.fillStyle(0xffffff, 0.8);
    for (let k = 0.25; k < 1; k += 0.25) g.fillRect(s.x + (tipX - s.x) * k - 6, s.armY - thick / 2, 12, thick);
    g.fillStyle(sn > 0 ? 0xffd23f : 0xc9a12f, 1);
    g.fillCircle(tipX, s.armY, thick * 0.75);
  }

  return {
    update(dt) {
      const b = player.body;
      for (const s of sweepers) {
        const before = s.theta;
        s.theta += s.omega * dt;
        if (s.theta > Math.PI * 2) {
          s.theta -= Math.PI * 2;
          s.laps++;
          // a little faster every lap, up to 1.6x
          s.omega = Math.min((s.speed ?? 1.6) * spin * 1.6, s.omega * 1.06);
        }
        draw(s);

        // Where does the arm cross the hot dog's path? Only while it is in front (sin θ ≥ D/len).
        const sn = Math.sin(s.theta);
        const cross = sn >= D / s.len ? s.x + (D * Math.cos(s.theta)) / sn : null;
        const prev = s.prevCross;
        s.prevCross = cross;
        if (cross === null || prev === null || before > s.theta) continue;
        if (scene.takeover || scene.respawning || player.time < s.hitUntil) continue;

        const lo = Math.min(prev, cross) - 30;
        const hi = Math.max(prev, cross) + 30;
        const low = b.bottom > s.armY - 18 && b.y < s.armY + 18; // legs at arm height
        if (player.x > lo && player.x < hi && low) {
          s.hitUntil = player.time + 800;
          const dir = Math.sign(cross - prev) || -1;
          player.knock(dir);
          b.setVelocity(420 * dir, -520);
          sfx.boing();
          sfx.giggle();
          if (!hinted) {
            hinted = true;
            speak('Boing! Jump over the sweeper!');
          }
        }
      }
    },
  };
}
