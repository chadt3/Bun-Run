// Room 7: Zip Line Over Foam Lava. Grab the handle (✋) and whizz over the lava.
import { CFG } from '../config.js';

export default {
  id: 'zipline',
  name: 'Zip Line',
  theme: { wall: 0x5a2d82, floor: 0x5fe08a, foam: 0xffd23f },
  width: 3600,
  height: 900,
  floorY: 640,
  start: { x: 140 },
  ground: [
    { x: 0, w: 900 },
    { x: 1650, w: 500 },
    { x: 2800, w: 800 },
  ],
  blocks: [
    // launch towers with a step up
    { x: 560, y: 560, w: 120, h: 80, color: 0xffb03a },
    { x: 680, y: 460, w: 220, h: 180, color: 0xff8fc7 },
    { x: 1950, y: 560, w: 80, h: 80, color: 0xffb03a },
    { x: 2030, y: 460, w: 120, h: 180, color: 0xff8fc7 },
  ],
  softPits: [
    { x: 900, w: 750, y: 640, kind: 'lava' },
    { x: 2150, w: 650, y: 640, kind: 'lava' },
  ],
  ziplines: [
    { x1: 860, y1: 330, x2: 1780, y2: 510, ground1: 460, ground2: 640 },
    { x1: 2100, y1: 330, x2: 2950, y2: 510, ground1: 460, ground2: 640 },
  ],
  stars: [
    { x: 1300, y: 480 },
    { x: 2520, y: 490 },
  ],
  checkpoints: [
    { x: 1720, y: 640 },
    { x: 2900, y: 640 },
  ],
  trampolines: [{ x: 3020, w: 220 }],
  doors: [
    { id: 'd1', x: 380 },
    { id: 'd2', x: 1850 },
  ],
  gate: { x: 3350, minSpeed: CFG.gates.zipline },
  exit: { x: 3500 },
};
