// Adaptive difficulty: a few first-try answers in a row => a bit harder,
// a couple of questions in a row with a miss => a bit easier. Never a penalty.
import { CFG } from '../config.js';
import { LITTLE_LEVELS, makeLittleQuestion } from './little.js';
import { BIG_LEVELS, makeBigQuestion } from './big.js';

export function maxLevelFor(profileId) {
  return profileId === 'big' ? BIG_LEVELS.length : LITTLE_LEVELS.length;
}

export function newAdaptive() {
  return { level: 1, streak: 0, misses: 0 };
}

/** firstTry: true if the question was answered right with no wrong taps. Returns a new state. */
export function recordResult(state, firstTry, maxLevel, rules = CFG.adaptive) {
  let { level, streak, misses } = state;
  if (firstTry) {
    streak += 1;
    misses = 0;
    if (streak >= rules.upAfterCorrectInARow) {
      level = Math.min(maxLevel, level + 1);
      streak = 0;
    }
  } else {
    misses += 1;
    streak = 0;
    if (misses >= rules.downAfterMissesInARow) {
      level = Math.max(1, level - 1);
      misses = 0;
    }
  }
  return { level, streak, misses };
}

/** Make a question for a profile, trying not to repeat the last one. */
export function makeQuestion(profileId, level, rng = Math.random, avoidKey = null) {
  const make = profileId === 'big' ? makeBigQuestion : makeLittleQuestion;
  let q = make(level, rng);
  for (let i = 0; i < 8 && q.key === avoidKey; i++) q = make(level, rng);
  return q;
}
