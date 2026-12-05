// The bundled market history (lib/market-history.js). These assertions are the
// reason to trust the table: a transcription slip that broke any one of them
// would otherwise sit in the data for years, quietly skewing every simulation.
// Run with: node --test tests/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../lib/market-history.js');

const col = i => M.HISTORY.map(r => r[i]);
const sd = v => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); };

test('the table is complete, with one row per year and no gaps', () => {
  assert.equal(M.FIRST, 1928);
  assert.equal(M.HISTORY.length, M.LAST - M.FIRST + 1);
  M.HISTORY.forEach((r, i) => {
    assert.equal(r[0], M.FIRST + i, `row ${i} is out of order`);
    assert.equal(r.length, 5, `year ${r[0]} does not have all five columns`);
    for (const v of r.slice(1)) assert.ok(Number.isFinite(v) && v > -1 && v < 2, `year ${r[0]} has an implausible value ${v}`);
  });
});

test('it reproduces the published nominal geometric averages', () => {
  // Damodaran's own summary rows for 1928-present: stocks ~10%, 10-yr T-bonds
  // ~4.6-5%, T-bills ~3.3%.
  assert.ok(Math.abs(M.geometric(col(1)) - 0.100) < 0.004, `stocks ${M.geometric(col(1))}`);
  assert.ok(Math.abs(M.geometric(col(2)) - 0.047) < 0.004, `bonds ${M.geometric(col(2))}`);
  assert.ok(Math.abs(M.geometric(col(3)) - 0.034) < 0.004, `bills ${M.geometric(col(3))}`);
});

test('it reproduces the widely cited real returns and volatility', () => {
  const realStocks = M.geometric(M.realSeries({ stocks: 1 }).map(x => x.real));
  const realBonds = M.geometric(M.realSeries({ bonds: 1 }).map(x => x.real));
  assert.ok(Math.abs(realStocks - 0.068) < 0.005, `real stocks ${realStocks}`); // ~6.8%/yr
  assert.ok(Math.abs(realBonds - 0.017) < 0.006, `real bonds ${realBonds}`);   // ~1.5-2%/yr
  assert.ok(Math.abs(sd(col(1)) - 0.195) < 0.015, `stock sd ${sd(col(1))}`);   // ~19-20%
});

test('the worst and best years are the ones the record actually has', () => {
  const byStock = M.HISTORY.slice().sort((a, b) => a[1] - b[1]);
  assert.equal(byStock[0][0], 1931);                    // -43.8%, the worst year there is
  assert.equal(byStock[1][0], 2008);                    // -36.6%
  assert.equal(byStock[byStock.length - 1][0], 1954);   // +52.6%, the best
  // 2022 is the year both halves of a 60/40 fell together; it has to be in here
  // or the simulation cannot produce that kind of year at all.
  const y2022 = M.HISTORY.find(r => r[0] === 2022);
  assert.ok(y2022[1] < -0.15 && y2022[2] < -0.15, 'stocks and bonds should both be sharply negative in 2022');
});

test('inflation is carried alongside, and the inflationary years are intact', () => {
  const by = y => M.HISTORY.find(r => r[0] === y)[4];
  assert.ok(by(1980) > 0.12, 'the 1980 inflation spike is missing');
  assert.ok(by(1932) < -0.09, 'the 1932 deflation is missing');
  assert.ok(by(2022) > 0.07, 'the 2022 inflation is missing');
  // Real returns must differ from nominal, i.e. inflation is genuinely applied.
  const s = M.realSeries({ stocks: 1 });
  assert.ok(s.every(x => Math.abs(x.real - x.nominal) > 1e-9 || Math.abs(x.infl) < 1e-9));
});

test('a mix is normalized, and blends between its parts', () => {
  assert.deepEqual(M.normalize({ stocks: 2, bonds: 2 }), { stocks: 0.5, bonds: 0.5, bills: 0 });
  assert.deepEqual(M.normalize({}), { stocks: 1, bonds: 0, bills: 0 }); // empty falls back to all stocks
  const g = mix => M.geometric(M.realSeries(mix).map(x => x.real));
  const all = g({ stocks: 1 }), none = g({ bonds: 1 }), mid = g({ stocks: 0.6, bonds: 0.4 });
  assert.ok(none < mid && mid < all, `${none} < ${mid} < ${all}`);
});
