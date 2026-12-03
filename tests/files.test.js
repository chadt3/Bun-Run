import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOMS } from '../src/rooms/index.js';
import { ROOM_ORDER, CFG } from '../src/config.js';

const root = new URL('..', import.meta.url).pathname;

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('the offline service worker lists every game file', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'([^']+\.(?:js|html|png|webmanifest))'/g)].map((m) => m[1]);
  for (const f of walk(join(root, 'src'))) {
    const rel = relative(root, f);
    assert.ok(listed.includes(rel), `sw.js FILES is missing ${rel}`);
  }
  for (const f of listed) assert.ok(existsSync(join(root, f)), `sw.js lists ${f} but it does not exist`);
});

test('every room is set up properly', () => {
  assert.deepEqual(Object.keys(ROOMS).sort(), [...ROOM_ORDER].sort());
  for (const id of ROOM_ORDER) {
    const r = ROOMS[id];
    assert.equal(r.id, id);
    assert.ok(r.gate && r.gate.minSpeed === CFG.gates[id], `${id} gate uses CFG.gates`);
    if (r.gate.roof) {
      // the finale: out through the roof hatch, right above the Boss Trampoline
      assert.ok(r.exit.roof && r.exit.y === r.gate.y, `${id}: roof exit sits above the roof`);
      assert.ok(r.trampolines.some((t) => t.boss && t.x < r.gate.x && t.x + t.w > r.gate.x), `${id}: Boss Trampoline under the hatch`);
    } else {
      assert.ok(r.exit.x > r.gate.x, `${id}: exit is past the gate`);
    }
    assert.ok(r.trampolines.length >= 1, `${id}: has a Power-Up Trampoline`);
    assert.ok(r.doors.length >= 1, `${id}: has a math door`);
    const ids = r.doors.map((d) => d.id);
    assert.equal(new Set(ids).size, ids.length, `${id}: door ids are unique`);
    for (const d of r.doors) assert.ok(d.x < r.gate.x, `${id}: door ${d.id} is before the gate`);
    // a trampoline you can get back to from the gate (nothing blocks the way except open doors)
    assert.ok(r.trampolines.some((t) => t.x < r.gate.x), `${id}: trampoline before the gate`);
  }
  // each room asks for more Bounce Power than the last
  const mins = ROOM_ORDER.map((id) => ROOMS[id].gate.minSpeed);
  for (let i = 1; i < mins.length; i++) assert.ok(mins[i] > mins[i - 1]);
});
