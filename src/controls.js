// One shared controls state. The on-screen buttons (UI scene) and the keyboard both write to it;
// the room reads it every frame.

export const controls = {
  left: false,
  right: false,
  jump: false, // held
  jumpPressed: false, // true for one frame when jump goes down
  grabPressed: false, // true for one frame
};

const prev = { jump: false, grab: false };
// Key presses are latched so a very quick tap between two frames is never lost.
const latch = { jump: false, grab: false };
const sources = { touch: { left: false, right: false, jump: false, grab: false }, keys: { left: false, right: false, jump: false, grab: false } };

export function setSource(name, state) {
  Object.assign(sources[name], state);
}

/** Combine sources and work out "just pressed". Call once per frame before reading. */
export function updateControls() {
  const t = sources.touch;
  const k = sources.keys;
  controls.left = t.left || k.left;
  controls.right = t.right || k.right;
  if (controls.left && controls.right) {
    controls.left = controls.right = false;
  }
  const jump = t.jump || k.jump;
  const grab = t.grab || k.grab;
  controls.jumpPressed = (jump && !prev.jump) || latch.jump;
  controls.grabPressed = (grab && !prev.grab) || latch.grab;
  latch.jump = latch.grab = false;
  controls.jump = jump;
  prev.jump = jump;
  prev.grab = grab;
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyE: 'grab',
};

/** Keyboard support for a computer (arrows / WASD, Space, E). */
export function installKeyboard() {
  const set = (e, down) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (down && !e.repeat && !sources.keys[action] && action in latch) latch[action] = true;
    sources.keys[action] = down;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  };
  window.addEventListener('keydown', (e) => set(e, true));
  window.addEventListener('keyup', (e) => set(e, false));
  window.addEventListener('blur', () => Object.assign(sources.keys, { left: false, right: false, jump: false, grab: false }));
}

export function resetControls() {
  for (const s of Object.values(sources)) Object.assign(s, { left: false, right: false, jump: false, grab: false });
  Object.assign(controls, { left: false, right: false, jump: false, jumpPressed: false, grabPressed: false });
  prev.jump = prev.grab = false;
  latch.jump = latch.grab = false;
}
