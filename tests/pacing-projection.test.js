// Month-end projection for a steady bucket (lib/pacing-math.js).
// Run with: node --test tests/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/pacing-math.js');

const $ = (d) => Math.round(d * 10000);
const dollars = (v) => Math.round(v / 10000);
// A bucket's history as bucketHistory() returns it.
const h = (usualByToday, usualMonth, months = 6) => ({ months, usualByToday: $(usualByToday), usualMonth: $(usualMonth), ranOut: 0, checked: months });
const naive = (spent, day, dim) => dollars((spent / day) * dim);
const proj = (spent, hist, day, dim = 31) => P.projectMonth($(spent), hist, day, dim);

test('a day-2 grocery run does not become a $2,400 month', () => {
  // Mark's real numbers: $156 spent by the 2nd, where $55 is usual by then and
  // $531 is a usual month.
  assert.equal(naive($(156), 2, 31), 2418); // what the old straight-line pace said
  assert.equal(dollars(proj(156, h(55, 531), 2)), 748);
});

test('a $1 median denominator does not project a $134,000 December', () => {
  // The real regression. Giving Gone Wild had spent $0, $0, $1, $2 and $555 by
  // the 20th over six months — a median of one dollar — and $1,089 had gone this
  // December. Dividing by that median gave 1,089x usual and projected $134,033.
  const gift = h(1, 181, 5);
  assert.equal(P.paceable(gift, 20, 31), false, 'a bucket like this cannot be paced at all');
  assert.equal(proj(1089, gift, 20, 31), null, 'and so it must decline to give a figure');
});

test('the gate keeps the buckets that genuinely spend through the month', () => {
  assert.equal(P.paceable(h(372, 467), 20, 31), true);  // groceries
  assert.equal(P.paceable(h(827, 1812), 20, 31), true); // work travel
  assert.equal(P.paceable(h(55, 531), 2, 31), true);    // groceries, early in the month
  assert.equal(P.paceable(h(1, 181, 5), 20, 31), false);
  assert.equal(P.paceable(h(0, 400), 2, 31), false, 'nothing usually spent by now says nothing');
  assert.equal(P.paceable(h(300, 400, 2), 20, 31), false, 'two months is not a history');
});

test('no single month may claim more than four times the usual', () => {
  // $200 usually gone by the 10th, $600 in a usual month.
  const hist = h(200, 600);
  // Past 4x the extrapolation stops growing; everything under it is untouched.
  assert.equal(dollars(proj(200 * 6, hist, 10)), dollars(proj(200 * 4, hist, 10)));
  assert.equal(dollars(proj(200 * 8, hist, 10)), dollars(proj(200 * 4, hist, 10)));
  assert.ok(dollars(proj(200 * 2, hist, 10)) < dollars(proj(200 * 4, hist, 10)));
  // Uncapped, 8x on the 10th would extrapolate past $3,000 rather than $1,659.
  assert.ok(dollars(proj(200 * 8, hist, 10)) < 1800);
  // Spending past the cap still shows, because the floor is what has gone.
  assert.equal(dollars(proj(200 * 12, hist, 10)), 2400);
  assert.equal(P.MAX_TRACKING, 4);
});

test('the same overspend lands harder later in the month', () => {
  // Spending evenly would leave usualMonth x day/dim gone by now, so this is a
  // bucket running at exactly twice its usual pace, seen at three points.
  const at = (day) => {
    const usualBy = 531 * (day / 31);
    return dollars(proj(usualBy * 2, h(usualBy, 531), day));
  };
  assert.ok(at(2) < at(10) && at(10) < at(25), `expected rising: ${at(2)}, ${at(10)}, ${at(25)}`);
  assert.ok(at(25) > 900, `late in the month it should be most of the way to 2x, got ${at(25)}`);
});

test('a quiet start pulls the projection below a usual month, but not to zero', () => {
  const p = dollars(proj(5, h(55, 531), 2));
  assert.ok(p > 5 && p < 531, `expected between spent and usual, got ${p}`);
});

test('it never projects less than has already been spent', () => {
  assert.equal(proj(500, h(600, 531), 28), $(500));
  assert.equal(proj(900, h(900, 531), 20), $(900));
});

test('no usable history means no projection, and the caller falls back', () => {
  assert.equal(proj(156, null, 2), null);
  assert.equal(proj(156, h(55, 0), 2), null);
  assert.equal(proj(156, { months: 0, usualByToday: $(55), usualMonth: $(531) }, 2), null);
});

test('by the end of the month it has converged on what actually happened', () => {
  const p = dollars(proj(700, h(531, 531), 31));
  assert.ok(Math.abs(p - 700) < 40, `expected to land near 700, got ${p}`);
});

test('K sets how fast the month outweighs the history', () => {
  const args = [$(156), h(55, 531), 2, 31];
  const slow = P.projectMonth(...args, 30);
  const fast = P.projectMonth(...args, 1);
  const k7 = P.projectMonth(...args);
  assert.ok(slow < k7 && k7 < fast);
  assert.equal(P.PRIOR_DAYS, 7);
});
