// Room 5: Dodgeball Room. Dodge the balls, grab one (hand button) and throw it at the 3 targets
// to open the wall.
import { CFG } from '../config.js';

export default {
  id: 'dodgeball',
  name: 'Dodgeball Room',
  theme: { wall: 0xc44a3a, floor: 0x3ec1ff, foam: 0xffd23f },
  width: 3350,
  height: 720,
  floorY: 640,
  start: { x: 140 },
  ground: [{ x: 0, w: 3350 }],
  blocks: [
    { x: 1350, y: 520, w: 180, h: 36, color: 0x5fe08a },
    { x: 1750, y: 440, w: 180, h: 36, color: 0xff8fc7 },
  ],
  trampolines: [
    { x: 380, w: 220 },
    { x: 2720, w: 200 },
  ],
  doors: [
    { id: 'd1', x: 900 },
    { id: 'd2', x: 2560 },
  ],
  dodgeball: {
    wallX: 2400,
    targets: [
      { y: 560 },
      { y: 440 },
      { y: 320 },
    ],
    looseBalls: [1150, 1500, 1850],
    cannon: { x: 2340, y: 180 },
    maxBalls: 6,
  },
  gate: { x: 3020, minSpeed: CFG.gates.dodgeball },
  exit: { x: 3200 },
};
