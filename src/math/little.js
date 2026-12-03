// "Little" (age 6): counting, adding within 10, biggest / smallest.
import { randInt, makeChoices, shuffle, pick } from './choices.js';

// The ladder: pictures first, then numbers only.
export const LITTLE_LEVELS = [
  { kind: 'count', max: 5 }, // 1
  { kind: 'count', max: 10 }, // 2
  { kind: 'biggest', max: 10 }, // 3
  { kind: 'add', max: 5, pictures: true }, // 4
  { kind: 'add', max: 10, pictures: true }, // 5
  { kind: 'smallest', max: 10 }, // 6
  { kind: 'add', max: 10, pictures: false }, // 7
  { kind: 'count', max: 20 }, // 8
];

const ICONS = ['ball', 'dino', 'star', 'hotdog'];
const ICON_WORDS = { ball: 'balls', dino: 'dinos', star: 'stars', hotdog: 'hot dogs' };

export function makeLittleQuestion(level, rng = Math.random) {
  const spec = LITTLE_LEVELS[Math.max(1, Math.min(level, LITTLE_LEVELS.length)) - 1];
  const icon = pick(ICONS, rng);

  if (spec.kind === 'count') {
    const min = spec.max > 10 ? 11 : spec.max > 5 ? 3 : 1;
    const n = randInt(min, spec.max, rng);
    return {
      kind: 'count',
      key: `count:${n}`,
      prompt: 'How many?',
      speech: `How many ${ICON_WORDS[icon]}?`,
      pictures: { icon, groups: [n] },
      choices: makeChoices(n, [n - 1, n + 1, n - 2, n + 2], rng),
      answer: n,
    };
  }

  if (spec.kind === 'add') {
    const total = randInt(2, spec.max, rng);
    const a = randInt(1, total - 1, rng);
    const b = total - a;
    return {
      kind: 'add',
      key: `add:${a}+${b}`,
      prompt: `${a} + ${b} = ?`,
      speech: `What is ${a} plus ${b}?`,
      pictures: spec.pictures ? { icon, groups: [a, b] } : null,
      choices: makeChoices(total, [total - 1, total + 1, total + 2, total - 2, a, b].filter((x) => x <= 12), rng),
      answer: total,
    };
  }

  // biggest / smallest: the 3 buttons are the 3 numbers, with dots under them.
  const nums = shuffle(Array.from({ length: spec.max }, (_, i) => i + 1), rng).slice(0, 3);
  const answer = spec.kind === 'biggest' ? Math.max(...nums) : Math.min(...nums);
  return {
    kind: spec.kind,
    key: `${spec.kind}:${nums.slice().sort((x, y) => x - y).join(',')}`,
    prompt: spec.kind === 'biggest' ? 'Biggest?' : 'Smallest?',
    speech: spec.kind === 'biggest' ? 'Which number is the biggest?' : 'Which number is the smallest?',
    pictures: null,
    choiceDots: true,
    choices: nums,
    answer,
  };
}
