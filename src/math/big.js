// "Big" (age 8): times tables 1-10. 2s, 10s and 5s first, then the rest.
import { randInt, makeChoices, pick } from './choices.js';

export const BIG_LEVELS = [
  { tables: [2] }, // 1
  { tables: [10] }, // 2
  { tables: [5] }, // 3
  { tables: [2, 5, 10] }, // 4
  { tables: [3, 4] }, // 5
  { tables: [6, 7] }, // 6
  { tables: [8, 9] }, // 7
  { tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, // 8
];

export function makeBigQuestion(level, rng = Math.random) {
  const spec = BIG_LEVELS[Math.max(1, Math.min(level, BIG_LEVELS.length)) - 1];
  const t = pick(spec.tables, rng);
  const n = randInt(1, 10, rng);
  // Mix up the order: "7 x 2" as well as "2 x 7".
  const [a, b] = rng() < 0.5 ? [t, n] : [n, t];
  const answer = a * b;
  const candidates = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, answer + 1, answer - 1, answer + 10, answer - 10];
  return {
    kind: 'times',
    key: `times:${Math.min(a, b)}x${Math.max(a, b)}`,
    prompt: `${a} × ${b} = ?`,
    speech: `What is ${a} times ${b}?`,
    pictures: null,
    choices: makeChoices(answer, candidates, rng),
    answer,
  };
}
