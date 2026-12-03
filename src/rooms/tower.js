// Room 6: Wobbly Play Structure Tower. Climb the nets (hold ⬆), cross the wobbly bridges,
// and get to the top deck.
import { CFG } from '../config.js';

export default {
  id: 'tower',
  name: 'Wobbly Tower',
  theme: { wall: 0x2f8f8a, floor: 0xff7a59, foam: 0xffd23f },
  width: 3200,
  height: 2000,
  floorY: 1920,
  start: { x: 140 },
  ground: [{ x: 0, w: 3200, y: 1920, h: 80 }],
  blocks: [
    { x: 1200, y: 1620, w: 400, h: 40, color: 0x5fe08a }, // A
    { x: 2000, y: 1620, w: 370, h: 40, color: 0xff8fc7 }, // B
    { x: 1600, y: 1320, w: 650, h: 40, color: 0x3ec1ff }, // C
    { x: 720, y: 1320, w: 480, h: 40, color: 0xffb03a }, // D
    { x: 900, y: 1020, w: 500, h: 40, color: 0xb47cff }, // E
    { x: 1800, y: 1020, w: 600, h: 40, color: 0x5fe08a }, // F
    { x: 2400, y: 720, w: 800, h: 1200, color: 0xff7a59 }, // the top deck
  ],
  tower: {
    // climbing nets sit just beside a platform's edge, from the floor below to a bit above it
    nets: [
      { x: 1100, y: 1570, w: 78, h: 350 },
      { x: 2272, y: 1270, w: 78, h: 350 },
      { x: 800, y: 970, w: 78, h: 350 },
      { x: 2300, y: 670, w: 78, h: 350 },
    ],
    bridges: [
      { x: 1600, y: 1620, w: 400 },
      { x: 1200, y: 1320, w: 400 },
      { x: 1400, y: 1020, w: 400 },
    ],
    tubes: [
      { x: 1250, y: 1920, w: 500, color: 0x3ec1ff },
      { x: 1850, y: 1920, w: 420, color: 0xff8fc7 },
    ],
  },
  trampolines: [
    { x: 260, w: 240 },
    { x: 2650, w: 180, y: 720 },
  ],
  doors: [
    { id: 'd1', x: 600 },
    { id: 'd2', x: 2540, y: 720 },
  ],
  gate: { x: 2900, y: 720, minSpeed: CFG.gates.tower },
  exit: { x: 3080, y: 720 },
};
