// Super Slide: walk off the top and WHOOSH down a long twisty slide. Tap ⬆ to hop and catch
// the stars over the slide. At the bottom you shoot off the end.
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

const HALF = 46; // half the hot dog's body height

export function setupSlide(scene, def) {
  const player = scene.player;
  const pts = def.points.map(([x, y]) => ({ x, y }));
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a, b, len, start: total, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len });
    total += len;
  }
  const at = (s) => {
    s = Phaser.Math.Clamp(s, 0, total);
    const seg = segs.find((g) => s <= g.start + g.len) || segs[segs.length - 1];
    const k = (s - seg.start) / seg.len;
    return { x: seg.a.x + (seg.b.x - seg.a.x) * k, y: seg.a.y + (seg.b.y - seg.a.y) * k, seg };
  };

  // --- draw the slide: a wide shiny ribbon with rails, and some legs holding it up ---
  const g = scene.add.graphics().setDepth(5);
  const legs = scene.add.graphics().setDepth(2);
  legs.fillStyle(0x4b4b6b, 1);
  const floorY = scene.roomDef.floorY;
  for (let i = 1; i < pts.length - 1; i++) legs.fillRoundedRect(pts[i].x - 10, pts[i].y, 20, floorY - pts[i].y, 8);
  const stroke = (w, color, dy) => {
    g.lineStyle(w, color, 1);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y + dy);
    for (const p of pts.slice(1)) g.lineTo(p.x, p.y + dy);
    g.strokePath();
  };
  stroke(34, 0xb8432f, 14);
  stroke(24, def.color ?? 0xff7a59, 8);
  stroke(8, 0xffffff, 2);
  for (const p of pts) {
    g.fillStyle(def.color ?? 0xff7a59, 1);
    g.fillCircle(p.x, p.y + 8, 12);
  }

  let riding = false;
  let cooldownUntil = 0;

  function start() {
    riding = true;
    player.hold();
    let s = 0;
    let v = 300;
    let hop = 0;
    let hopV = 0;
    sfx.sproing(0.5);
    speak('Wheee!');
    scene.takeover = {
      update(dt, controls) {
        const { seg } = at(s);
        // downhill = faster; always keeps moving
        v = Phaser.Math.Clamp(v + 1300 * seg.dy * dt, 250, 950);
        s += v * dt;
        // tap ⬆ to hop up and grab stars
        if (controls.jumpPressed && hop === 0) {
          hopV = 620;
          sfx.jump();
        }
        if (hop > 0 || hopV > 0) {
          hop += hopV * dt;
          hopV -= 1600 * dt;
          if (hop <= 0) {
            hop = 0;
            hopV = 0;
            player.squash.kick(4);
          }
        }
        const p = at(s);
        player.facing = Math.sign(seg.dx) || 1;
        player.placeAt(p.x, p.y - HALF - hop, seg.dx * v, seg.dy * v - hopV);
        if (s >= total) {
          // shoot off the end!
          scene.takeover = null;
          riding = false;
          cooldownUntil = scene.time.now + 1500;
          player.release(seg.dx * v * 0.9 + (def.launch?.vx ?? 0), Math.min(0, seg.dy * v) + (def.launch?.vy ?? -350));
          sfx.boing();
          speak('Yahoo!');
        }
      },
      cancel() {
        riding = false;
      },
    };
  }

  return {
    update() {
      if (riding || scene.takeover || scene.respawning || scene.time.now < cooldownUntil) return;
      const p0 = pts[0];
      if (Math.abs(player.x - p0.x) < 40 && Math.abs(player.body.bottom - p0.y) < 50) start();
    },
  };
}
