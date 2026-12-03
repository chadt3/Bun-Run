import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeChoices, shuffle } from '../src/math/choices.js';
import { LITTLE_LEVELS, makeLittleQuestion } from '../src/math/little.js';
import { BIG_LEVELS, makeBigQuestion } from '../src/math/big.js';
import { makeQuestion, recordResult, newAdaptive, maxLevelFor } from '../src/math/adaptive.js';

// Deterministic random numbers so failures are repeatable.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function checkChoices(q) {
  assert.equal(q.choices.length, 3, `3 buttons for ${q.key}`);
  assert.equal(new Set(q.choices).size, 3, `distinct choices for ${q.key}: ${q.choices}`);
  assert.ok(q.choices.includes(q.answer), `answer included for ${q.key}`);
  for (const c of q.choices) assert.ok(Number.isInteger(c) && c > 0, `positive integer choice ${c} in ${q.key}`);
}

test('makeChoices always gives 3 distinct positives including the answer', () => {
  const rng = seeded(1);
  for (let answer = 1; answer <= 100; answer++) {
    const c = makeChoices(answer, [answer, 0, -3, answer + 1, answer + 1], rng);
    assert.equal(c.length, 3);
    assert.equal(new Set(c).size, 3);
    assert.ok(c.includes(answer));
    assert.ok(c.every((x) => x > 0));
  }
});

test('shuffle keeps the same items', () => {
  const a = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(a, seeded(2)).sort(), a);
});

test('Little questions are correct at every level', () => {
  const rng = seeded(3);
  for (let level = 1; level <= LITTLE_LEVELS.length; level++) {
    const spec = LITTLE_LEVELS[level - 1];
    for (let i = 0; i < 300; i++) {
      const q = makeLittleQuestion(level, rng);
      checkChoices(q);
      assert.equal(q.kind, spec.kind);
      if (q.kind === 'count') {
        assert.equal(q.pictures.groups[0], q.answer);
        assert.ok(q.answer >= 1 && q.answer <= spec.max);
      } else if (q.kind === 'add') {
        const [a, b] = q.prompt.split(/[+=]/).map((s) => parseInt(s, 10));
        assert.equal(a + b, q.answer);
        assert.ok(q.answer <= spec.max && a >= 1 && b >= 1);
        assert.equal(!!q.pictures, spec.pictures);
        if (q.pictures) assert.deepEqual(q.pictures.groups, [a, b]);
      } else if (q.kind === 'biggest') {
        assert.equal(q.answer, Math.max(...q.choices));
      } else if (q.kind === 'smallest') {
        assert.equal(q.answer, Math.min(...q.choices));
      }
      assert.ok(q.speech.length > 0);
    }
  }
});

test('Big questions are correct times tables at every level', () => {
  const rng = seeded(4);
  for (let level = 1; level <= BIG_LEVELS.length; level++) {
    const tables = BIG_LEVELS[level - 1].tables;
    for (let i = 0; i < 300; i++) {
      const q = makeBigQuestion(level, rng);
      checkChoices(q);
      const [a, b] = q.prompt.split(/[×=]/).map((s) => parseInt(s, 10));
      assert.equal(a * b, q.answer);
      assert.ok(tables.includes(a) || tables.includes(b), `${a}x${b} uses tables ${tables}`);
      assert.ok(a >= 1 && a <= 10 && b >= 1 && b <= 10);
    }
  }
});

test('out-of-range levels are clamped, not crashing', () => {
  checkChoices(makeLittleQuestion(0));
  checkChoices(makeLittleQuestion(99));
  checkChoices(makeBigQuestion(-1));
  checkChoices(makeBigQuestion(99));
});

test('makeQuestion avoids repeating the previous question', () => {
  const rng = seeded(5);
  let prev = null;
  let repeats = 0;
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion('big', 1, rng, prev);
    if (q.key === prev) repeats++;
    prev = q.key;
  }
  assert.ok(repeats < 5, `few repeats (${repeats})`);
});

test('adaptive: 3 first-try answers in a row level up', () => {
  const max = maxLevelFor('little');
  let s = newAdaptive();
  s = recordResult(s, true, max);
  s = recordResult(s, true, max);
  assert.equal(s.level, 1);
  s = recordResult(s, true, max);
  assert.equal(s.level, 2);
  assert.equal(s.streak, 0);
});

test('adaptive: 2 missed questions in a row level down, never below 1', () => {
  const max = maxLevelFor('big');
  let s = { level: 3, streak: 2, misses: 0 };
  s = recordResult(s, false, max);
  assert.equal(s.level, 3);
  assert.equal(s.streak, 0);
  s = recordResult(s, false, max);
  assert.equal(s.level, 2);
  s = recordResult(s, false, max);
  s = recordResult(s, false, max);
  assert.equal(s.level, 1);
  s = recordResult(s, false, max);
  s = recordResult(s, false, max);
  assert.equal(s.level, 1);
});

test('adaptive: a miss between correct answers resets the streak', () => {
  const max = maxLevelFor('little');
  let s = newAdaptive();
  s = recordResult(s, true, max);
  s = recordResult(s, true, max);
  s = recordResult(s, false, max);
  s = recordResult(s, true, max);
  s = recordResult(s, true, max);
  assert.equal(s.level, 1);
  s = recordResult(s, true, max);
  assert.equal(s.level, 2);
});

test('adaptive: never goes above the top level', () => {
  const max = maxLevelFor('big');
  let s = { level: max, streak: 0, misses: 0 };
  for (let i = 0; i < 9; i++) s = recordResult(s, true, max);
  assert.equal(s.level, max);
});
