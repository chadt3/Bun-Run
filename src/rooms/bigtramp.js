// Room 4: Giant Trampoline. Bounce again and again to go higher, and reach the top ledge.
import { CFG } from '../config.js';

export default {
  id: 'bigtramp',
  name: 'Giant Trampoline',
  theme: { wall: 0x2f5fb3, floor: 0x7b5cff, foam: 0xffd23f },
  width: 2400,
  height: 1600,
  floorY: 1520,
  start: { x: 140 },
  ground: [{ x: 0, w: 2400, y: 1520, h: 80 }],
  blocks: [
    { x: 1250, y: 1350, w: 200, h: 40, color: 0x5fe08a },
    { x: 1500, y: 1100, w: 200, h: 40, color: 0xff8fc7 },
    // the tall tower with the exit on top
    { x: 1820, y: 800, w: 580, h: 720, color: 0xff7a59 },
  ],
  trampolines: [{ x: 640, w: 500, giant: true }],
  doors: [
    { id: 'd1', x: 460 },
    { id: 'd2', x: 1960, y: 800 },
  ],
  gate: { x: 2140, y: 800, minSpeed: CFG.gates.bigtramp },
  exit: { x: 2300, y: 800 },
};
