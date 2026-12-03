// Room 2: Dinosaur Block Maze. Climb the foam dinos; push the block to get over the tall wall.
import { CFG } from '../config.js';

export default {
  id: 'dino',
  name: 'Dinosaur Block Maze',
  theme: { wall: 0x3a8f6a, floor: 0x5fe08a, foam: 0xffd23f },
  width: 3650,
  height: 720,
  floorY: 640,
  start: { x: 140 },
  ground: [{ x: 0, w: 3650 }],
  dinos: [
    { x: 700, w: 300, h: 100, color: 0x4cc46a },
    { x: 2150, w: 340, h: 130, color: 0x5aa9ff },
  ],
  blocks: [
    // the tall wall, and a step on its far side so you can always come back
    { x: 1800, y: 400, w: 70, h: 240, color: 0xff7a59 },
    { x: 1870, y: 520, w: 120, h: 120, color: 0xffb03a },
  ],
  pushBlocks: [{ x: 1500, w: 110, h: 110, color: 0xffd23f }],
  trampolines: [
    { x: 280, w: 220 },
    { x: 2860, w: 220 },
  ],
  doors: [
    { id: 'd1', x: 1300 },
    { id: 'd2', x: 2720 },
  ],
  gate: { x: 3260, minSpeed: CFG.gates.dino },
  exit: { x: 3460 },
};
