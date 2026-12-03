// Room 11: Super Slide. Walk off the top and whoosh down. Tap ⬆ to hop for the stars.
import { CFG } from '../config.js';

export default {
  id: 'slide',
  name: 'Super Slide',
  theme: { wall: 0x8f2a6a, floor: 0xffd23f, foam: 0x3ec1ff },
  width: 4000,
  height: 1500,
  floorY: 1420,
  start: { x: 140, y: 400 },
  ground: [
    { x: 0, w: 700, y: 400, h: 60 },
    { x: 0, w: 4000, y: 1420, h: 80 },
  ],
  slide: {
    points: [
      [690, 400],
      [1100, 620],
      [1400, 700],
      [1700, 900],
      [1900, 940],
      [2300, 1150],
      [2500, 1180],
      [2700, 1330],
    ],
    launch: { vx: 0, vy: -250 },
  },
  // over the slide: only reachable with a hop
  stars: [
    { x: 1250, y: 514 },
    { x: 1800, y: 774 },
    { x: 2400, y: 1019 },
  ],
  checkpoints: [{ x: 3000, y: 1420 }],
  trampolines: [{ x: 3450, w: 220 }],
  doors: [
    { id: 'd1', x: 420, y: 400 },
    { id: 'd2', x: 3300 },
  ],
  gate: { x: 3750, minSpeed: CFG.gates.slide },
  exit: { x: 3890 },
};
