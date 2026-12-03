// Wobbly Play Structure Tower: climbing nets (hold ⬆ to climb), wobbly rope bridges that sag
// under you, and tubes to run through.
import { shade } from '../art.js';

export function setupTower(scene, def) {
  const player = scene.player;

  // --- nets ---
  const netG = scene.add.graphics().setDepth(4);
  const nets = def.nets.map((n) => ({ ...n }));
  const drawNets = (t) => {
    netG.clear();
    for (const n of nets) {
      const sway = Math.sin(t * 2 + n.x) * 4;
      netG.fillStyle(0xffffff, 0.08);
      netG.fillRect(n.x, n.y, n.w, n.h);
      netG.lineStyle(4, 0xfff1c9, 0.85);
      for (let y = n.y; y <= n.y + n.h; y += 30) netG.lineBetween(n.x + sway * (y - n.y) / n.h, y, n.x + n.w + sway * (y - n.y) / n.h, y);
      for (let x = n.x; x <= n.x + n.w; x += 25) netG.lineBetween(x, n.y, x + sway, n.y + n.h);
      netG.fillStyle(0xff7a59, 1);
      netG.fillRoundedRect(n.x - 6, n.y - 8, n.w + 12, 14, 7);
    }
  };

  // --- wobbly bridges (stand on them from above, jump up through them from below) ---
  const bridges = def.bridges.map((b) => {
    const zone = scene.add.zone(b.x + b.w / 2, b.y + 8, b.w, 16);
    scene.physics.add.existing(zone, true);
    zone.body.checkCollision.down = false;
    zone.body.checkCollision.left = false;
    zone.body.checkCollision.right = false;
    scene.physics.add.collider(player.zone, zone);
    const g = scene.add.graphics().setDepth(6);
    return { ...b, zone, g, sag: 0, sagV: 0, at: b.x + b.w / 2 };
  });
  const drawBridge = (b) => {
    const g = b.g;
    g.clear();
    const yAt = (x) => {
      const k = Math.max(0, 1 - Math.abs(x - b.at) / (b.w * 0.6));
      return b.y + b.sag * k * Math.sin((Math.PI * (x - b.x)) / b.w);
    };
    // rope rails
    g.lineStyle(5, 0x8a5a2b, 1);
    g.beginPath();
    g.moveTo(b.x, b.y - 46);
    for (let x = b.x; x <= b.x + b.w; x += 20) g.lineTo(x, yAt(x) - 46);
    g.strokePath();
    // planks
    for (let x = b.x; x < b.x + b.w; x += 34) {
      const y = yAt(x + 15);
      g.fillStyle(0x5a3a1b, 1);
      g.fillRoundedRect(x, y + 2, 30, 16, 5);
      g.fillStyle(x % 68 < 34 ? 0xffb03a : 0xff8fc7, 1);
      g.fillRoundedRect(x, y, 30, 14, 5);
      g.lineStyle(2, 0x8a5a2b, 1);
      g.lineBetween(x + 15, y, x + 15, yAt(x + 15) - 46);
    }
    // posts
    g.fillStyle(0x7b5cff, 1);
    g.fillRoundedRect(b.x - 10, b.y - 60, 20, 80, 8);
    g.fillRoundedRect(b.x + b.w - 10, b.y - 60, 20, 80, 8);
  };

  // --- tubes (just for fun: run through them) ---
  for (const t of def.tubes || []) {
    const back = scene.add.graphics().setDepth(3);
    back.fillStyle(shade(t.color || 0x3ec1ff, -30), 1);
    back.fillRoundedRect(t.x, t.y - 120, t.w, 120, 60);
    const front = scene.add.graphics().setDepth(27);
    front.fillStyle(t.color || 0x3ec1ff, 0.45);
    front.fillRoundedRect(t.x, t.y - 120, t.w, 120, 60);
    front.lineStyle(6, 0xffffff, 0.5);
    for (let x = t.x + 40; x < t.x + t.w - 20; x += 50) front.lineBetween(x, t.y - 112, x, t.y - 8);
  }

  let time = 0;
  return {
    env(e) {
      const b = player.body;
      e.climbing = nets.some((n) => player.x > n.x && player.x < n.x + n.w && b.bottom > n.y && b.y < n.y + n.h);
    },
    update(dt) {
      time += dt;
      drawNets(time);
      const b = player.body;
      for (const br of bridges) {
        const on = b.touching.down && Math.abs(b.bottom - br.y) < 8 && player.x > br.x && player.x < br.x + br.w;
        if (on) br.at = player.x;
        const target = on ? 16 : 0;
        br.sagV += ((target - br.sag) * 120 - br.sagV * 8) * dt;
        br.sag += br.sagV * dt;
        drawBridge(br);
      }
    },
  };
}
