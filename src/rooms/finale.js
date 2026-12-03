// Room 13: The Great Escape. Bounce on the Boss Trampoline with FULL Bounce Power and
// burst through the roof into the sky!
import { CFG } from '../config.js';

export default {
  id: 'finale',
  name: 'The Great Escape',
  theme: { wall: 0x23234f, floor: 0xffd23f, foam: 0xff5d73 },
  width: 2400,
  height: 2600,
  floorY: 2520,
  start: { x: 140 },
  ground: [{ x: 0, w: 2400, y: 2520, h: 80 }],
  trampolines: [{ x: 1000, w: 520, boss: true }],
  stars: [
    { x: 1260, y: 2000 },
    { x: 1260, y: 1600 },
    { x: 1260, y: 1200 },
  ],
  doors: [
    { id: 'd1', x: 500, ceilingY: 840 },
    { id: 'd2', x: 800, ceilingY: 840 },
  ],
  // the roof: its hatch only bursts open at full Bounce Power
  gate: { roof: true, x: 1260, y: 760, w: 400, minSpeed: CFG.gates.finale },
  exit: { roof: true, x: 1260, y: 760 },
  finale: {},
};
