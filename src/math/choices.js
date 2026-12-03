// Small helpers for building 3 answer buttons. No Phaser here, so Node can test it.

export function randInt(min, max, rng = Math.random) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Returns 3 shuffled, distinct, positive numbers, one of which is `answer`.
 * `candidates` are preferred wrong answers (e.g. off-by-one); anything invalid is skipped.
 */
export function makeChoices(answer, candidates, rng = Math.random, count = 3) {
  const wrong = [];
  const ok = (n) => Number.isInteger(n) && n > 0 && n !== answer && !wrong.includes(n);
  for (const c of shuffle(candidates, rng)) {
    if (wrong.length >= count - 1) break;
    if (ok(c)) wrong.push(c);
  }
  // Fallback: walk outward from the answer until we have enough.
  for (let d = 1; wrong.length < count - 1; d++) {
    if (ok(answer + d)) wrong.push(answer + d);
    if (wrong.length < count - 1 && ok(answer - d)) wrong.push(answer - d);
  }
  return shuffle([answer, ...wrong], rng);
}
