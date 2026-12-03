// Progress is saved per profile in localStorage (on the phone).
// Everything is wrapped so a broken or missing save never stops the game.
import { CFG, ROOM_ORDER, TOPPINGS } from './config.js';
import { maxLevelFor } from './math/adaptive.js';

export const SAVE_KEY = 'hotdog-bounce-escape';
export const SAVE_VERSION = 1;

export function defaultRoom() {
  return { done: false, star: false, doorsOpen: [] };
}

export function defaultProfile() {
  const rooms = {};
  for (const id of ROOM_ORDER) rooms[id] = defaultRoom();
  return {
    speed: 0,
    math: { level: 1, streak: 0, misses: 0 },
    rooms,
    // Toppings are owned once their room is done (see toppingOwned); this only stores on/off.
    toppings: Object.fromEntries(TOPPINGS.map((t) => [t.id, { on: true }])),
  };
}

export function toppingOwned(profile, id) {
  const t = TOPPINGS.find((tt) => tt.id === id);
  return !!(t && profile.rooms[t.room] && profile.rooms[t.room].done);
}

/** The toppings the hot dog is wearing right now: { ketchup: true, ... } */
export function wornToppings(profile) {
  const out = {};
  for (const t of TOPPINGS) out[t.id] = toppingOwned(profile, t.id) && profile.toppings[t.id].on;
  return out;
}

export function defaultSave() {
  return { v: SAVE_VERSION, profiles: { little: defaultProfile(), big: defaultProfile() } };
}

const num = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt);
const bool = (v, dflt) => (typeof v === 'boolean' ? v : dflt);

function cleanProfile(raw, profileId) {
  const p = defaultProfile();
  if (!raw || typeof raw !== 'object') return p;
  p.speed = num(raw.speed, 0, CFG.speed.max, 0);
  const m = raw.math || {};
  p.math.level = Math.round(num(m.level, 1, maxLevelFor(profileId), 1));
  p.math.streak = Math.round(num(m.streak, 0, 99, 0));
  p.math.misses = Math.round(num(m.misses, 0, 99, 0));
  for (const id of ROOM_ORDER) {
    const r = raw.rooms && raw.rooms[id];
    if (!r || typeof r !== 'object') continue;
    p.rooms[id].done = bool(r.done, false);
    p.rooms[id].star = bool(r.star, false);
    p.rooms[id].doorsOpen = Array.isArray(r.doorsOpen) ? r.doorsOpen.filter((d) => typeof d === 'string') : [];
  }
  for (const t of TOPPINGS) {
    const tr = raw.toppings && raw.toppings[t.id];
    if (tr && typeof tr === 'object') p.toppings[t.id].on = bool(tr.on, true);
  }
  return p;
}

/** Turn whatever was stored (string, object, junk) into a valid save. */
export function migrate(raw) {
  let data = raw;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return defaultSave();
    }
  }
  if (!data || typeof data !== 'object') return defaultSave();
  // Future versions: add upgrade steps here, e.g. if (data.v === 1) data = upgradeV1toV2(data).
  const profiles = data.profiles || {};
  return {
    v: SAVE_VERSION,
    profiles: { little: cleanProfile(profiles.little, 'little'), big: cleanProfile(profiles.big, 'big') },
  };
}

function safeLocalStorage() {
  try {
    const s = globalThis.localStorage;
    const t = '__hdbe_test__';
    s.setItem(t, '1');
    s.removeItem(t);
    return s;
  } catch {
    return null;
  }
}

export function createStore(storage = safeLocalStorage()) {
  const memory = new Map();
  const backend = storage || {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, v),
  };
  let data = null;

  const store = {
    load() {
      let raw = null;
      try {
        raw = backend.getItem(SAVE_KEY);
      } catch {
        raw = null;
      }
      data = raw ? migrate(raw) : defaultSave();
      return data;
    },
    get data() {
      return data || store.load();
    },
    profile(id) {
      return store.data.profiles[id];
    },
    save() {
      try {
        backend.setItem(SAVE_KEY, JSON.stringify(store.data));
        return true;
      } catch {
        return false;
      }
    },
    resetProfile(id) {
      store.data.profiles[id] = defaultProfile();
      store.save();
    },
    isRoomUnlocked(profileId, roomId) {
      const i = ROOM_ORDER.indexOf(roomId);
      if (i <= 0) return true;
      return store.profile(profileId).rooms[ROOM_ORDER[i - 1]].done;
    },
  };
  return store;
}

/** Ask the browser to keep our save even when storage is low (best effort). */
export function requestPersistentStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch {
    /* ignore */
  }
}
