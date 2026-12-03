import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, defaultSave, createStore, toppingOwned, wornToppings, SAVE_KEY, SAVE_VERSION } from '../src/save.js';
import { ROOM_ORDER, TOPPINGS } from '../src/config.js';

function fakeStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), _m: m };
}

test('corrupt or empty saves become a fresh save', () => {
  for (const junk of ['{not json', 'null', '42', '"hi"', '[]', null, undefined, 7]) {
    const s = migrate(junk);
    assert.equal(s.v, SAVE_VERSION);
    assert.deepEqual(Object.keys(s.profiles).sort(), ['big', 'little']);
    assert.equal(s.profiles.little.speed, 0);
  }
});

test('a partial save is filled in and keeps what it had', () => {
  const s = migrate(JSON.stringify({ profiles: { big: { speed: 33, rooms: { lobby: { done: true } } } } }));
  assert.equal(s.profiles.big.speed, 33);
  assert.equal(s.profiles.big.rooms.lobby.done, true);
  assert.equal(s.profiles.big.rooms.lobby.star, false);
  assert.deepEqual(s.profiles.big.rooms.lobby.doorsOpen, []);
  for (const id of ROOM_ORDER) assert.ok(s.profiles.big.rooms[id]);
  assert.equal(s.profiles.little.speed, 0);
  assert.equal(toppingOwned(s.profiles.big, 'ketchup'), true); // lobby done => ketchup won
  assert.equal(toppingOwned(s.profiles.little, 'ketchup'), false);
  for (const t of TOPPINGS) assert.equal(s.profiles.big.toppings[t.id].on, true);
});

test('bad values are clamped into range', () => {
  const s = migrate({
    profiles: {
      little: { speed: 9999, math: { level: 50, streak: -4 }, rooms: { dino: { done: 'yes', doorsOpen: ['a', 3] } } },
      big: { speed: -5, math: { level: 'x' } },
    },
  });
  assert.equal(s.profiles.little.speed, 100);
  assert.equal(s.profiles.little.math.level, 8);
  assert.equal(s.profiles.little.math.streak, 0);
  assert.equal(s.profiles.little.rooms.dino.done, false);
  assert.deepEqual(s.profiles.little.rooms.dino.doorsOpen, ['a']);
  assert.equal(s.profiles.big.speed, 0);
  assert.equal(s.profiles.big.math.level, 1);
});

test('store saves and loads round trip', () => {
  const storage = fakeStorage();
  const a = createStore(storage);
  a.load();
  a.profile('little').speed = 12;
  a.profile('little').rooms.lobby.done = true;
  a.profile('little').toppings.mustard.on = false;
  assert.ok(a.save());
  const b = createStore(storage);
  b.load();
  assert.equal(b.profile('little').speed, 12);
  assert.equal(toppingOwned(b.profile('little'), 'ketchup'), true);
  assert.equal(b.profile('little').toppings.mustard.on, false);
  assert.equal(b.isRoomUnlocked('little', 'dino'), true);
  assert.equal(b.isRoomUnlocked('little', 'ballpit'), false);
  assert.equal(b.isRoomUnlocked('big', 'dino'), false);
  assert.equal(b.isRoomUnlocked('big', 'lobby'), true);
});

test('reset only clears one profile', () => {
  const storage = fakeStorage({ [SAVE_KEY]: JSON.stringify({ profiles: { little: { speed: 40 }, big: { speed: 50 } } }) });
  const st = createStore(storage);
  st.load();
  st.resetProfile('big');
  const again = createStore(storage);
  again.load();
  assert.equal(again.profile('little').speed, 40);
  assert.equal(again.profile('big').speed, 0);
});

test('store still works when storage throws (e.g. private mode)', () => {
  const broken = {
    getItem() {
      throw new Error('nope');
    },
    setItem() {
      throw new Error('nope');
    },
  };
  const st = createStore(broken);
  assert.deepEqual(st.load(), defaultSave());
  st.profile('big').speed = 5;
  assert.equal(st.save(), false);
  assert.equal(st.profile('big').speed, 5);
});

test('toppings are won by finishing their room, and can be switched off', () => {
  const s = migrate({ profiles: { little: { rooms: { lobby: { done: true }, dodgeball: { done: true } }, toppings: { mustard: { on: false } } } } });
  const p = s.profiles.little;
  assert.equal(toppingOwned(p, 'ketchup'), true);
  assert.equal(toppingOwned(p, 'mustard'), true);
  assert.equal(toppingOwned(p, 'pickle'), false);
  const worn = wornToppings(p);
  assert.equal(worn.ketchup, true);
  assert.equal(worn.mustard, false);
  assert.equal(worn.pickle, false);
});

test('a version-1 save from before the new rooms still loads', () => {
  const old = {
    v: 1,
    profiles: {
      little: { speed: 61, rooms: { lobby: { done: true, star: true }, dodgeball: { done: true } }, toppings: { ketchup: { owned: true, on: false } } },
    },
  };
  const p = migrate(JSON.stringify(old)).profiles.little;
  assert.equal(p.speed, 61);
  assert.equal(p.rooms.lobby.star, true);
  assert.equal(p.rooms.finale.done, false);
  assert.equal(p.toppings.ketchup.on, false);
  assert.equal(toppingOwned(p, 'mustard'), true);
});
