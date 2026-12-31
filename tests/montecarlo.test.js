// The Monte Carlo engine (lib/montecarlo-math.js).
// Run with: node --test tests/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../lib/market-history.js');
require('../lib/fire-math.js');
const MC = require('../lib/montecarlo-math.js');

const pots = (o = {}) => ({
  now: { free: o.nf || 0, tax: o.nt || 0 },
  r55: { free: o.rf || 0, tax: o.rt || 0 },
  a59: { free: o.af || 0, tax: o.at || 0 },
});
// A plan with no debts, no house and no windfall, so the only moving part is
// the market. 1.26M split the way Mark's actually is; 20 years of horizon.
const plan = (over = {}) => Object.assign({
  pots0: pots({ nf: 18e3, nt: 178e3, rt: 578e3, af: 74e3, at: 417e3 }),
  baseM: 6500, saving: 10597, savingMix: null, debts: [], mortgageId: null,
  plan: { payoff: false, sellMonth: null, sellCost: 0, costsStop: 0, newCost: 0, newCash: 0 },
  windfallMonth: null, windfallAmount: 0, salePrice0: 0, apprAnnual: 0,
  inf: 0.03, infm: Math.pow(1.03, 1 / 12) - 1, rm: Math.pow(1.0388, 1 / 12) - 1,
  ssMonth: 120, ssMonthly: 2800, m55: 24, m59: 90, mMedicare: 144, year55: 2029,
  healthPremium: 300, withdrawTax: 0.15, debtAware: false,
  horizon: 240, cap: 240, startYear: 2026, startMonth: 11,
}, over);

test('the generator is deterministic: the same seed gives the same answer', () => {
  const a = MC.runPaths(plan(), 25, true, { paths: 200, seed: 7 });
  const b = MC.runPaths(plan(), 25, true, { paths: 200, seed: 7 });
  const c = MC.runPaths(plan(), 25, true, { paths: 200, seed: 8 });
  assert.equal(a.rate, b.rate, 'the same seed must reproduce exactly');
  assert.notEqual(a.rate, c.rate, 'a different seed should give a different sample');
});

test('bootstrap paths are the right length and drawn from the record', () => {
  const reals = M.realSeries({ stocks: 1 }).map(x => x.real);
  const set = new Set(reals.map(r => r.toFixed(10)));
  const p = MC.bootstrapPath(reals, 25, 5, MC.mulberry32(1));
  assert.equal(p.length, 25);
  for (const r of p) assert.ok(set.has(r.toFixed(10)), `${r} is not a year that happened`);
});

test('bootstrap keeps history in runs, not shuffled year by year', () => {
  const reals = M.realSeries({ stocks: 1 }).map(x => x.real);
  const idx = new Map(reals.map((r, i) => [r.toFixed(10), i]));
  const p = MC.bootstrapPath(reals, 40, 5, MC.mulberry32(3));
  // Inside a block, each year follows the one before it in the real record.
  let consecutive = 0;
  for (let i = 1; i < p.length; i++) {
    const a = idx.get(p[i - 1].toFixed(10)), b = idx.get(p[i].toFixed(10));
    if (b === (a + 1) % reals.length) consecutive++;
  }
  assert.ok(consecutive >= 28, `expected most years to follow on; got ${consecutive} of 39`);
});

test('cycles give one path per start year that fits in the record', () => {
  const reals = M.realSeries({ stocks: 1 }).map(x => x.real);
  assert.equal(MC.cyclePaths(reals, 20).length, reals.length - 20 + 1);
  assert.equal(MC.cyclePaths(reals, 1).length, reals.length);
  // Every cycle is a real stretch of history, in order.
  const c = MC.cyclePaths(reals, 20)[0];
  assert.deepEqual(Array.from(c), reals.slice(0, 20));
});

test('monthly rates compound back to the annual return they came from', () => {
  const rmAt = MC.rmAtFrom([0.12, -0.20]);
  assert.ok(Math.abs(Math.pow(1 + rmAt(0), 12) - 1.12) < 1e-9);
  assert.ok(Math.abs(Math.pow(1 + rmAt(13), 12) - 0.80) < 1e-9);
  assert.equal(rmAt(0), rmAt(11), 'a year holds one rate');
  assert.notEqual(rmAt(11), rmAt(12), 'and the next year is a different one');
});

test('an overwhelming pile of money always survives; nothing never does', () => {
  const rich = MC.runPaths(plan({ pots0: pots({ nf: 50e6 }) }), 0, true, { paths: 200 });
  assert.equal(rich.rate, 1);
  const broke = MC.runPaths(plan({ pots0: pots(), saving: 0 }), 0, true, { paths: 200 });
  assert.equal(broke.rate, 0);
  assert.equal(broke.fail, broke.n);
});

test('spending more never raises the odds', () => {
  const rate = base => MC.runPaths(plan({ baseM: base }), 25, true, { paths: 300, seed: 11 }).rate;
  const rates = [4000, 7000, 10000, 16000, 25000].map(rate);
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i] <= rates[i - 1], `${rates}`);
  assert.ok(rates[0] > rates[rates.length - 1], 'the ends should differ');
});

test('a failure caused by locked money is told apart from one caused by no money', () => {
  // Everything locked until 59 1/2, a sliver reachable, quitting now: the plan
  // breaks with a fortune sitting untouchable. That is a bridge failure.
  const bridge = MC.runPaths(plan({ pots0: pots({ nf: 30e3, at: 3e6 }), saving: 0, m59: 90 }), 0, false, { paths: 100 });
  assert.ok(bridge.failBridge > 0 && bridge.failBroke === 0, `bridge ${bridge.failBridge} broke ${bridge.failBroke}`);
  // The same plan with nothing locked away runs out for the ordinary reason.
  const broke = MC.runPaths(plan({ pots0: pots({ nf: 30e3 }), saving: 0 }), 0, false, { paths: 100 });
  assert.ok(broke.failBroke > 0 && broke.failBridge === 0, `bridge ${broke.failBridge} broke ${broke.failBroke}`);
});

test('the fan chart bands are ordered and start where the money is', () => {
  const r = MC.runPaths(plan(), 25, true, { paths: 300, track: true });
  const start = 18e3 + 178e3 + 578e3 + 74e3 + 417e3;
  assert.ok(Math.abs(r.band.p50[0] - start) < 1, `month 0 should be today's balance, got ${r.band.p50[0]}`);
  for (let t = 0; t <= 240; t += 12) {
    assert.ok(r.band.p10[t] <= r.band.p25[t], `p10 > p25 at ${t}`);
    assert.ok(r.band.p25[t] <= r.band.p50[t], `p25 > p50 at ${t}`);
    assert.ok(r.band.p50[t] <= r.band.p75[t], `p50 > p75 at ${t}`);
    assert.ok(r.band.p75[t] <= r.band.p90[t], `p75 > p90 at ${t}`);
  }
});

test('leaving later is never worse', () => {
  const c = MC.successByQuit(plan(), true, { paths: 200, from: 0, to: 120, step: 24 });
  assert.equal(c.points.length, 6);
  for (let i = 1; i < c.points.length; i++) {
    assert.ok(c.points[i].rate >= c.points[i - 1].rate - 0.02, `rate fell from ${c.points[i - 1].q} to ${c.points[i].q}`);
  }
});

test('historical cycles agree with the bootstrap to within sampling noise', () => {
  const o = plan({ baseM: 9000 });
  const boot = MC.runPaths(o, 25, true, { mode: 'bootstrap', paths: 2000 });
  const cyc = MC.runPaths(o, 25, true, { mode: 'cycles' });
  assert.ok(cyc.n > 50 && cyc.n < 100, `expected a cycle per start year, got ${cyc.n}`);
  assert.ok(Math.abs(boot.rate - cyc.rate) < 0.2, `bootstrap ${boot.rate} vs cycles ${cyc.rate}`);
});

test('"survive 90%" and "die with zero in the unluckiest tenth" are the same question', () => {
  // The two solvers come at the number from opposite ends. If the simulation and
  // the bisection are consistent they have to meet, and that is the single best
  // check on the whole engine.
  const o = plan();
  const bySurvival = MC.solveSpend(o, 25, true, { target: 'success', level: 0.9, paths: 600 });
  const byZero = MC.solveSpend(o, 25, true, { target: 'end', endAt: 0, pct: 10, minRate: 0.5, paths: 600 });
  assert.ok(Math.abs(bySurvival.monthly - byZero.monthly) < 150, `${bySurvival.monthly} vs ${byZero.monthly}`);
  assert.ok(Math.abs(byZero.rate - 0.9) < 0.05, `die-with-zero at the 10th percentile should survive ~90%, got ${byZero.rate}`);
});

test('the spending solver is bracketed, monotone and reports what bound it', () => {
  const o = plan();
  const safe = MC.solveSpend(o, 25, true, { target: 'success', level: 0.95, paths: 400 });
  const loose = MC.solveSpend(o, 25, true, { target: 'success', level: 0.75, paths: 400 });
  assert.ok(safe.monthly < loose.monthly, 'a higher bar must allow less spending');
  assert.ok(safe.feasible && Math.abs(safe.rate - 0.95) < 0.04);
  // Aiming to leave an estate allows less than aiming to leave nothing.
  const zero = MC.solveSpend(o, 25, true, { target: 'end', endAt: 0, pct: 10, paths: 400 });
  const estate = MC.solveSpend(o, 25, true, { target: 'end', endAt: 1e6, pct: 10, paths: 400 });
  assert.ok(estate.monthly < zero.monthly, `${estate.monthly} should be under ${zero.monthly}`);
  assert.ok(['end', 'risk'].includes(zero.boundBy));
});

test('a plan that cannot work at any spending says so instead of returning a number', () => {
  const hopeless = MC.solveSpend(plan({ pots0: pots({ nf: 100 }), saving: 0 }), 0, true, { target: 'success', level: 0.9, paths: 100 });
  assert.equal(hopeless.feasible, false);
  assert.equal(hopeless.monthly, 0);
});

test('"ends with" works at any percentile, not only the ones the chart draws', () => {
  // 0.40.2 only knew 10, 25, 50, 75 and 90; anything else solved to 0/mo.
  const at = pct => MC.solveSpend(plan(), 25, true, { target: 'end', endAt: 0, pct, minRate: 0.5, paths: 400 }).monthly;
  const p10 = at(10), p20 = at(20), p25 = at(25);
  assert.ok(p10 > 0 && p10 <= p20 && p20 <= p25, `expected ${p10} <= ${p20} <= ${p25}`);
});

test('what limited the spending is named correctly', () => {
  const solve = o => MC.solveSpend(plan(), 25, true, Object.assign({ target: 'end', endAt: 0, minRate: 0.5, paths: 400 }, o));
  assert.equal(solve({ pct: 10 }).boundBy, 'end', 'at the 10th percentile about 90% survive, nowhere near the risk floor');
  assert.equal(solve({ pct: 10, endAt: 1e6 }).boundBy, 'end');
  // 0.40.2 weighed dollars against a share of paths, so a plan with a lot left over always read as "risk".
  const rich = plan({ pots0: pots({ nf: 300e3, at: 1.5e6 }), baseM: 3000 });
  assert.equal(MC.solveSpend(rich, 12, true, { target: 'end', endAt: 0, pct: 10, minRate: 0.5, paths: 400 }).boundBy, 'end');
  assert.equal(solve({ pct: 50, endAt: 1e6 }).boundBy, 'end');
  assert.equal(solve({ pct: 90 }).boundBy, 'risk', 'a lucky run can spend far more than half of all paths survive');
});
