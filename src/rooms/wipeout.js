// Room 9: Wipeout Sweeper. Big foam arms spin round: jump over them!
import { CFG } from '../config.js';

export default {
  id: 'wipeout',
  name: 'Wipeout Sweeper',
  theme: { wall: 0x1f7a5a, floor: 0x3ec1ff, foam: 0xff8fc7 },
  width: 3450,
  height: 720,
  floorY: 640,
  start: { x: 140 },
  ground: [{ x: 0, w: 3450 }],
  wipeout: [
    { x: 1350, len: 420, h: 46, speed: 1.5 },
    { x: 2400, len: 460, h: 46, speed: 1.8, phase: 2 },
  ],
  trampolines: [
    { x: 350, w: 220 },
    { x: 2930, w: 180 },
  ],
  doors: [
    { id: 'd1', x: 750 },
    { id: 'd2', x: 1855 },
  ],
  gate: { x: 3200, minSpeed: CFG.gates.wipeout },
  exit: { x: 3340 },
};
