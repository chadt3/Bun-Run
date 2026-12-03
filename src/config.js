// All the tuning numbers live here so they are easy to change after playtesting.

export const CFG = {
  width: 1280,
  height: 720,
  gravity: 1400,

  // Bounce Power ("speed"). 0..max, never goes down.
  speed: {
    max: 100,
    walkPixelsPerPoint: 260, // walking on the ground: +1 every this many pixels (slow)
    trampolineGain: 3, // each trampoline bounce
    trampolineHeldBonus: 1, // extra if you hold jump while bouncing
  },

  // How Bounce Power turns into movement.
  move: {
    baseRun: 230,
    runPerSpeed: 3.0, // speed 100 => 530
    maxRun: 540,
    baseJump: 640,
    jumpPerSpeed: 2.4, // speed 100 => 880
    maxJump: 900,
    coyoteMs: 120, // can still jump a moment after walking off a ledge
    jumpBufferMs: 140, // jump pressed just before landing still counts
  },

  trampoline: {
    baseBounce: 880,
    bouncePerSpeed: 3,
    comboStep: 110, // each bounce in a row goes a bit higher
    maxBounce: 1650,
    bossMaxBounce: 2250, // the finale's Boss Trampoline
  },

  // Minimum Bounce Power to get through each room's exit gate.
  gates: {
    lobby: 10,
    dino: 20,
    ballpit: 30,
    bigtramp: 45,
    dodgeball: 60,
    tower: 65,
    zipline: 70,
    cannon: 75,
    wipeout: 80,
    balloons: 85,
    slide: 90,
    castle: 95,
    finale: 100, // the roof only bursts open at full Bounce Power
  },

  // "Big" gets slightly harder rooms; "Little" gets more time.
  difficulty: {
    little: { balloonPopMs: 2600, wipeoutSpin: 0.8, castleStompMs: 6500 },
    big: { balloonPopMs: 1600, wipeoutSpin: 1.0, castleStompMs: 4500 },
  },

  // Adaptive math difficulty.
  adaptive: {
    upAfterCorrectInARow: 3, // first-try correct answers in a row to level up
    downAfterMissesInARow: 2, // questions in a row with a wrong try to level down
  },

  colors: {
    bun: 0xf2b45c,
    bunDark: 0xd98f3a,
    bunLight: 0xffd28a,
    sausage: 0xe0604a,
    sausageDark: 0xb8432f,
    ketchup: 0xc0141c,
    text: '#3b2a5a',
    good: 0x3ecf6e,
    sky: 0x8fd3ff,
  },

  font: '"Arial Rounded MT Bold", "Nunito", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif',
};

export const ROOM_ORDER = [
  'lobby',
  'dino',
  'ballpit',
  'bigtramp',
  'dodgeball',
  'tower',
  'zipline',
  'cannon',
  'wipeout',
  'balloons',
  'slide',
  'castle',
  'finale',
];

/** Toppings are the hot dog's outfits. Each one is won by finishing a room. */
export const TOPPINGS = [
  { id: 'ketchup', name: 'Ketchup', room: 'lobby' },
  { id: 'mustard', name: 'Mustard', room: 'dodgeball' },
  { id: 'relish', name: 'Relish', room: 'zipline' },
  { id: 'onions', name: 'Onions', room: 'wipeout' },
  { id: 'sprinkles', name: 'Sprinkles', room: 'slide' },
  { id: 'pickle', name: 'Pickle Hat', room: 'castle' },
  { id: 'golden', name: 'Golden Trail', room: 'finale' },
];

export const PROFILES = {
  little: { id: 'little', name: 'Little', scale: 0.9, color: 0x6ad1ff },
  big: { id: 'big', name: 'Big', scale: 1.1, color: 0xff8fc7 },
};

/**
 * The game is always 720 tall; its width follows the screen shape (1280..1600) so a wide
 * iPhone has no empty side bars and the buttons sit right under your thumbs.
 */
export function chooseGameWidth() {
  const el = document.getElementById('game');
  let w = el?.clientWidth || window.innerWidth;
  let h = el?.clientHeight || window.innerHeight;
  if (h > w) [w, h] = [h, w]; // started in portrait: plan for landscape
  const aspect = w / Math.max(1, h);
  return Math.round(Math.min(1600, Math.max(1280, 720 * aspect)));
}

export function runSpeedFor(speed) {
  return Math.min(CFG.move.maxRun, CFG.move.baseRun + speed * CFG.move.runPerSpeed);
}

export function jumpSpeedFor(speed) {
  return Math.min(CFG.move.maxJump, CFG.move.baseJump + speed * CFG.move.jumpPerSpeed);
}
