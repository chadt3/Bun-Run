// Room 1: The Lobby (tutorial). Hop the steps, bounce on the trampoline, open the door, pass the gate.
import { CFG } from '../config.js';

export default {
  id: 'lobby',
  name: 'The Lobby',
  theme: { wall: 0x7b5cff, floor: 0x3ec1ff, foam: 0xff8fc7 },
  width: 2600,
  height: 720,
  floorY: 640,
  start: { x: 150 },
  hints: true,
  ground: [{ x: 0, w: 2600 }],
  blocks: [
    { x: 480, y: 590, w: 180, h: 50, color: 0xffb03a },
    { x: 660, y: 540, w: 180, h: 100, color: 0xff8fc7 },
    { x: 1010, y: 330, w: 200, h: 36, color: 0x5fe08a },
  ],
  trampolines: [{ x: 960, w: 260 }],
  doors: [{ id: 'd1', x: 1480 }],
  gate: { x: 2020, minSpeed: CFG.gates.lobby },
  exit: { x: 2380 },
};
