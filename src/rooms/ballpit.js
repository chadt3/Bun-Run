// Room 3: The Ball Pit. Wade and swim through the balls (tap jump to swim up).
// A secret star hides in a nook at the bottom.
import { CFG } from '../config.js';

export default {
  id: 'ballpit',
  name: 'The Ball Pit',
  theme: { wall: 0xd9487a, floor: 0xffb03a, foam: 0x3ec1ff },
  width: 3600,
  height: 1000,
  floorY: 640,
  start: { x: 140 },
  ground: [
    { x: 0, w: 1100, y: 640, h: 360 },
    { x: 2100, w: 1500, y: 640, h: 180 },
    { x: 2350, w: 1250, y: 820, h: 180 },
    { x: 1100, w: 1250, y: 960, h: 40 },
  ],
  ballPit: { x1: 1100, x2: 2100, top: 640, bottom: 960, count: 150, swimX2: 2350 },
  secretStar: { x: 2250, y: 900 },
  trampolines: [
    { x: 340, w: 220 },
    { x: 2700, w: 220 },
  ],
  doors: [
    { id: 'd1', x: 900 },
    { id: 'd2', x: 2500 },
  ],
  gate: { x: 3060, minSpeed: CFG.gates.ballpit },
  exit: { x: 3380 },
};
