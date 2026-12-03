// Room 12: Bouncy Castle Boss. Jump the stomp waves, answer its 3 question boxes, watch it go flat.
import { CFG } from '../config.js';

export default {
  id: 'castle',
  name: 'Bouncy Castle Boss',
  theme: { wall: 0x4a2a7a, floor: 0x5fe08a, foam: 0xffb03a },
  width: 3100,
  height: 1000,
  floorY: 920,
  start: { x: 140 },
  ground: [{ x: 0, w: 3100, y: 920, h: 80 }],
  blocks: [{ x: 1250, y: 770, w: 160, h: 150, color: 0xffb03a }],
  castle: {
    x: 1500,
    w: 560,
    h: 340,
    panels: [
      { id: 'c1', dx: 10, up: 120 }, // on the front, from the floor
      { id: 'c2', dx: 200, up: 420 }, // on top of the castle
      { id: 'c3', dx: 380, up: 600 }, // up high: bounce on the castle to reach it
    ],
  },
  trampolines: [
    { x: 350, w: 220 },
    { x: 2250, w: 220 },
  ],
  doors: [{ id: 'd1', x: 750 }],
  gate: { x: 2700, minSpeed: CFG.gates.castle },
  exit: { x: 2900 },
};
