// Room 10: Balloon Bounce. Hop across balloon platforms before they POP.
import { CFG } from '../config.js';

export default {
  id: 'balloons',
  name: 'Balloon Bounce',
  theme: { wall: 0x3a7bd5, floor: 0xff8fc7, foam: 0xffd23f },
  width: 3400,
  height: 900,
  floorY: 640,
  start: { x: 140 },
  ground: [
    { x: 0, w: 700 },
    { x: 1500, w: 350 },
    { x: 2700, w: 700 },
  ],
  softPits: [
    { x: 700, w: 800, y: 640, kind: 'foam' },
    { x: 1850, w: 850, y: 640, kind: 'foam' },
  ],
  balloons: [
    { x: 860, y: 560 },
    { x: 1100, y: 480, bob: 30 },
    { x: 1350, y: 560 },
    { x: 2010, y: 560 },
    { x: 2260, y: 470, bob: 30 },
    { x: 2510, y: 540 },
  ],
  checkpoints: [
    { x: 1560, y: 640 },
    { x: 2780, y: 640 },
  ],
  trampolines: [{ x: 2850, w: 220 }],
  doors: [
    { id: 'd1', x: 450 },
    { id: 'd2', x: 1700 },
  ],
  gate: { x: 3120, minSpeed: CFG.gates.balloons },
  exit: { x: 3270 },
};
