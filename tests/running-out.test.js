// What the Pacing card claims (lib/pacing-math.js): run-outs are facts only,
// and everything else is a comparison with the bucket's own past.
// Run with: node --test tests/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/pacing-math.js');

const $ = (d) => Math.round(d * 10000);
const dollars = (v) => Math.round(v / 10000);
const ep = (date) => Date.parse(`${date}T00:00:00Z`) / 1000;
const ACCT = 'a1';
const categories = [{ id: 'c1', name: 'Everyday' }];

const bucket = (id, name, assigned, ym = '2026-12') => ({
  id, name, categoryId: 'c1',
  assignments: [{ year: Number(ym.slice(0, 4)), month: Number(ym.slice(5)), amount: $(assigned) }],
});
const tx = (date, amount, id, payee = '') => [ACCT, ep(date), $(-amount), false, id, payee, 'T'];

// Six months of groceries: four trips a month, ~$531 in all, ~$55 of it by the 2nd.
function history(id) {
  const out = [];
  for (const ym of ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']) {
    out.push(tx(`${ym}-02`, 55, id), tx(`${ym}-09`, 150, id), tx(`${ym}-17`, 170, id), tx(`${ym}-25`, 156, id));
  }
  return out;
}
// A gift bucket: one burst a month, on whichever day it happens to fall.
function burstHistory(id) {
  const days = { '2026-06': 26, '2026-07': 29, '2026-08': 2, '2026-09': 19, '2026-10': 28, '2026-11': 25 };
  const amts = { '2026-06': 100, '2026-07': 285, '2026-08': 1, '2026-09': 555, '2026-10': 40, '2026-11': 181 };
  return Object.keys(days).map((ym) => tx(`${ym}-${String(days[ym]).padStart(2, '0')}`, amts[ym], id));
}

const build = (rows, buckets, today) => P.buildPacing({ categories, buckets, rows, today });
const row = (p, id) => p.buckets.find((b) => b.id === id);
const cmp = (p, id) => p.compare.find((b) => b.id === id);

test('a bursty gift bucket never gets a projection, however hot the month', () => {
  // The real regression: $1,089 spent by the 20th against a $1 median by then.
  const b = bucket('g', 'Giving Gone Wild', 1200);
  const rows = [...burstHistory('g')];
  for (const d of [1, 3, 6, 10, 11, 14, 16]) rows.push(tx(`2026-12-${String(d).padStart(2, '0')}`, 155, 'g'));
  const p = build(rows, [b], '2026-12-20');
  const r = row(p, 'g');

  assert.equal(r.paceable, false, 'its history cannot support a pace');
  assert.equal(r.projectedMonth, null, 'so it must not claim a month-end figure');
  assert.equal(r.pace, 0);
  assert.equal(r.atRisk, false, 'and it must not appear as running out');
  assert.equal(p.atRisk.length, 0);
  // It is still reported — against the usual month, which is the part that means something.
  const c = cmp(p, 'g');
  assert.ok(c, 'it belongs in the comparison');
  assert.equal(c.against, 'month');
  assert.equal(c.verdict, 'ahead');
  assert.ok(c.ratio > 3, `spent far above a usual month, got ${c.ratio}`);
  // And the range it usually runs is there to show instead of a projection.
  assert.equal(dollars(r.history.loMonth), 1);
  assert.equal(dollars(r.history.hiMonth), 555);
});

test('spending pace alone never produces a run-out date', () => {
  // Three times the usual grocery pace, a week in, with too little assigned.
  const b = bucket('g', 'Food & Groceries', 300);
  const rows = [...history('g')];
  for (let d = 1; d <= 10; d++) rows.push(tx(`2026-12-${String(d).padStart(2, '0')}`, 60, 'g'));
  const p = build(rows, [b], '2026-12-10');
  const r = row(p, 'g');
  assert.equal(r.cause, 'over', 'it is already below zero, which is a fact');
  // With enough assigned it is merely running hot, and claims nothing.
  const rich = row(build(rows, [bucket('g', 'Food & Groceries', 2000)], '2026-12-10'), 'g');
  assert.equal(rich.atRisk, false);
  assert.equal(rich.cause, null);
  assert.ok(rich.projectedMonth > 0, 'it still gets a projection, just not an alarm');
});

test('already overspent is a fact and shows on day 1', () => {
  const b = bucket('g', 'Food & Groceries', 100);
  const rows = [...history('g'), tx('2026-12-01', 140, 'g')];
  const r = row(build(rows, [b], '2026-12-01'), 'g');
  assert.equal(r.cause, 'over');
  assert.equal(r.atRisk, true);
});

test('a scheduled transaction that sinks the bucket is a fact and shows on day 1', () => {
  const b = bucket('i', 'Insurance', 300);
  const rows = [];
  for (const ym of ['2026-09', '2026-10', '2026-11']) rows.push(tx(`${ym}-05`, 150, 'i'), tx(`${ym}-20`, 150, 'i'));
  rows.push(tx('2026-12-01', 10, 'i'), tx('2026-12-20', 900, 'i', 'Insurer'));
  const p = build(rows, [b], '2026-12-01');
  const r = row(p, 'i');
  assert.equal(r.cause, 'scheduled');
  assert.equal(r.atRisk, true);
  assert.equal(r.trigger.payee, 'Insurer');
  assert.equal(r.runsOutOn, '2026-12-20', 'on the day the transaction is dated');
});

test('a day-2 grocery run is reported as ahead of pace, not as running out', () => {
  const b = bucket('g', 'Food & Groceries', 486);
  const rows = [...history('g'), tx('2026-12-01', 96, 'g'), tx('2026-12-02', 60, 'g')];
  const p = build(rows, [b], '2026-12-02');
  const r = row(p, 'g');
  assert.equal(r.atRisk, false);
  assert.equal(p.atRisk.length, 0);
  assert.ok(Math.abs(dollars(r.projectedMonth) - 748) <= 2, `projected ${dollars(r.projectedMonth)}`);
  const c = cmp(p, 'g');
  assert.equal(c.against, 'today', 'a steady bucket is compared with the same point in past months');
  assert.equal(c.verdict, 'ahead');
});

test('a bucket spending at its usual pace reads as on pace', () => {
  const b = bucket('g', 'Food & Groceries', 600);
  const rows = [...history('g'), tx('2026-12-02', 55, 'g')];
  const p = build(rows, [b], '2026-12-02');
  assert.equal(p.atRisk.length, 0);
  assert.equal(cmp(p, 'g').verdict, 'on');
  assert.ok(Math.abs(dollars(row(p, 'g').projectedMonth) - 531) <= 2);
});

test('a quiet month reads as behind, and is not hidden', () => {
  const b = bucket('g', 'Food & Groceries', 600);
  const rows = [...history('g'), tx('2026-12-02', 5, 'g')];
  const c = cmp(build(rows, [b], '2026-12-02'), 'g');
  assert.equal(c.verdict, 'behind');
  assert.ok(c.ratio < 0.2);
});

test('the comparison is ordered by how far from usual a bucket is', () => {
  const rows = [...history('a'), ...history('b'), ...history('c')];
  rows.push(tx('2026-12-02', 55, 'a'));   // on pace
  rows.push(tx('2026-12-02', 300, 'b'));  // well ahead
  rows.push(tx('2026-12-02', 10, 'c'));   // behind
  const p = build(rows, [bucket('a', 'A', 600), bucket('b', 'B', 600), bucket('c', 'C', 600)], '2026-12-02');
  assert.equal(p.compare[0].id, 'b', 'furthest from usual comes first');
  assert.equal(p.compare[p.compare.length - 1].id, 'a', 'and the one on pace comes last');
});
