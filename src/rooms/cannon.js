// Room 8: Foam Cube Cannon. Hop in, wait for a good angle, and tap ⬆ to blast across the pit.
import { CFG } from '../config.js';

export default {
  id: 'cannon',
  name: 'Foam Cannon',
  theme: { wall: 0x2a3f8f, floor: 0xffb03a, foam: 0x5fe08a },
  width: 3450,
  height: 900,
  floorY: 640,
  start: { x: 140 },
  ground: [
    { x: 0, w: 900 },
    { x: 1810, w: 1640 },
  ],
  softPits: [{ x: 900, w: 910, y: 640, kind: 'foam' }],
  cannon: { x: 760, y: 640, aimMin: 25, aimMax: 65, power: 1500 },
  // the bonus star sits at the top of a perfect 45° shot
  stars: [
    { x: 1585, y: 130 },
    { x: 2100, y: 560 },
  ],
  checkpoints: [{ x: 2000, y: 640 }],
  trampolines: [{ x: 2850, w: 220 }],
  doors: [
    { id: 'd1', x: 420 },
    { id: 'd2', x: 2650 },
  ],
  gate: { x: 3150, minSpeed: CFG.gates.cannon },
  exit: { x: 3320 },
};
