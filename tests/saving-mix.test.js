// Where each month's saving lands (lib/fire-math.js → stopWorkingScan.savingMix).
// Run with: node --test tests/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../lib/fire-math.js');

const pots = (o = {}) => ({
  now: { free: o.nowFree || 0, tax: o.nowTax || 0 },
  r55: { free: o.r55Free || 0, tax: o.r55Tax || 0 },
  a59: { free: o.a59Free || 0, tax: o.a59Tax || 0 },
});
// No growth and no inflation, so every case is plain arithmetic.
const base = (over = {}) => Object.assign({
  pots0: pots(), baseM: 1000, saving: 0, savingMix: null, debts: [], mortgageId: null,
  plan: { payoff: false, sellMonth: null, sellCost: 0, costsStop: 0, newCost: 0, newCash: 0 },
  windfallMonth: null, windfallAmount: 0, salePrice0: 0, apprAnnual: 0,
  inf: 0, infm: 0, rm: 0, ssMonth: null, ssMonthly: 0,
  m55: 60, m59: 120, mMedicare: null, year55: 2028,
  healthPremium: 0, withdrawTax: 0, debtAware: false,
  horizon: 240, cap: 240, startYear: 2026, startMonth: 0,
}, over);
const scan = over => F.stopWorkingScan(base(over));
const to = (tier, pretax, amount) => ({ tier, pretax, amount });

// Someone 10 years from 59½ with most of their money locked until then.
const locked = { pots0: pots({ nowFree: 20000, a59Tax: 400000 }), saving: 2000 };

test('with no mix, saving still lands in the proportions it always did', () => {
  const r = scan(locked);
  // 95% of the balance is locked, so 95% of every new dollar is locked too.
  assert.ok(r.strict.q > 60, `expected a long wait, got ${r.strict.q}`);
});

test('directing the same saving to a taxable account builds the bridge', () => {
  const withMix = scan(Object.assign({}, locked, { savingMix: [to('now', false, 2000)] }));
  const without = scan(locked);
  assert.ok(withMix.strict.q < without.strict.q, `${withMix.strict.q} should beat ${without.strict.q}`);
});

test('directing it to an IRA is worse than leaving it alone', () => {
  const toIra = scan(Object.assign({}, locked, { savingMix: [to('a59', true, 2000)] }));
  const without = scan(locked);
  assert.ok(toIra.strict.q >= without.strict.q);
});

test('a mix splits saving across tiers in its own proportions', () => {
  // Half to taxable, half to an IRA: between the two single-destination answers.
  const half = scan(Object.assign({}, locked, { savingMix: [to('now', false, 1000), to('a59', true, 1000)] }));
  const all = scan(Object.assign({}, locked, { savingMix: [to('now', false, 2000)] }));
  const none = scan(Object.assign({}, locked, { savingMix: [to('a59', true, 2000)] }));
  assert.ok(half.strict.q > all.strict.q && half.strict.q < none.strict.q, `${all.strict.q} < ${half.strict.q} < ${none.strict.q}`);
});

test('the mix is read as proportions, not as dollars', () => {
  // The same destinations written at a different scale must give the same answer:
  // the scan spreads `saving`, and the mix only says where it goes.
  const a = scan(Object.assign({}, locked, { savingMix: [to('now', false, 3), to('r55', true, 1)] }));
  const b = scan(Object.assign({}, locked, { savingMix: [to('now', false, 300), to('r55', true, 100)] }));
  assert.equal(a.strict.q, b.strict.q);
});

test('an empty mix falls back rather than losing the saving', () => {
  const empty = scan(Object.assign({}, locked, { savingMix: [] }));
  const nul = scan(locked);
  assert.equal(empty.strict.q, nul.strict.q);
});

test('a pre-tax destination is grossed up when it is drawn', () => {
  const o = { pots0: pots({ nowFree: 10000 }), saving: 2000, withdrawTax: 0.25, m59: 0 };
  const free = scan(Object.assign({}, o, { savingMix: [to('now', false, 1)] }));
  const pre = scan(Object.assign({}, o, { savingMix: [to('now', true, 1)] }));
  assert.ok(pre.strict.q > free.strict.q, 'pre-tax money has to stretch further to cover the same spending');
});

test('locked saving only pays off after the bridge; reachable saving shortens it', () => {
  // 5,000 of reachable money against 1,000/mo of spending buys 5 months of bridge
  // and nothing more, so where the next 5,000/mo goes decides everything.
  const o = { pots0: pots({ nowFree: 5000 }), m59: 120 };
  const nothing = scan(Object.assign({}, o, { saving: 0 }));
  const locked59 = scan(Object.assign({}, o, { saving: 5000, savingMix: [to('a59', false, 1)] }));
  const reachable = scan(Object.assign({}, o, { saving: 5000, savingMix: [to('now', false, 1)] }));

  // Money in the 59 1/2 pot still counts — but only for the years after it opens,
  // so it cannot move you past the five months of bridge you can actually cross.
  assert.equal(locked59.strict.q, 115, 'stops five months short of 59 1/2 and no sooner');
  assert.ok(locked59.strict.q < nothing.strict.q, 'it is still better than not saving');
  // The same money, reachable, is worth six years of it.
  assert.ok(reachable.strict.q < locked59.strict.q - 60, `${reachable.strict.q} vs ${locked59.strict.q}`);
});
