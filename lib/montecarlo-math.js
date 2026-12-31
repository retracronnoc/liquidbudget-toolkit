/**
 * Monte Carlo for "when can you stop working?".
 *
 * The usual retirement Monte Carlo asks whether a single pot of money outlives
 * you. That is the wrong question for anyone leaving before 59 1/2, because the
 * way these plans actually break is liquidity, not arithmetic: the money you
 * can reach runs dry while a fortune sits locked in accounts you are too young
 * to touch. So every path here runs the same three-pot drawdown the
 * deterministic scan runs (LBTFire.runPlan) — any age, at 55, at 59 1/2, each
 * split into taxed and untaxed — and a path that fails is labelled by WHICH of
 * those two things went wrong.
 *
 * Returns come from real history (lib/market-history.js), never from a normal
 * distribution. Two modes:
 *   bootstrap — stitch together random multi-year blocks of history. Blocks,
 *     not single years, because what kills an early retirement is a bad decade
 *     at the start, and independent draws cannot produce one.
 *   cycles    — FIRECalc's method: run the plan through every actual start year
 *     in the record. Not random at all, and far fewer samples, but it is the
 *     honest check on whatever the random version claims.
 */
(function (root) {
'use strict';

const M = root.LBTMarket || (typeof require !== 'undefined' ? require('./market-history.js') : null);
const F = root.LBTFire || (typeof require !== 'undefined' ? require('./fire-math.js') : null);

const DEFAULTS = {
  mode: 'bootstrap',   // 'bootstrap' | 'cycles'
  paths: 2000,
  blockYears: 5,
  mix: { stocks: 0.75, bonds: 0.2, bills: 0.05 },
  seed: 20260101,      // fixed, so the same question gives the same answer twice
};

/** Small deterministic PRNG: a run you can reproduce beats a run you cannot. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `years` annual real returns, stitched from random blocks of the record. */
function bootstrapPath(reals, years, blockYears, rnd) {
  const out = new Float64Array(years);
  const n = reals.length;
  let i = 0;
  while (i < years) {
    // Start anywhere; run forward, wrapping only inside this one block.
    let at = Math.floor(rnd() * n);
    for (let k = 0; k < blockYears && i < years; k++, i++, at++) out[i] = reals[at % n];
  }
  return out;
}

/**
 * One path per actual start year in the record. A window that would run past
 * the end of history is dropped rather than wrapped: splicing 2025 onto 1928
 * invents a transition that never happened, and the point of this mode is that
 * every path is something that really occurred.
 */
function cyclePaths(reals, years) {
  const out = [];
  for (let s = 0; s + years <= reals.length; s++) out.push(reals.slice(s, s + years));
  // History is shorter than the plan: use the longest windows there are, and
  // let the caller say so rather than quietly padding.
  if (!out.length) out.push(reals.slice());
  return out;
}

/** Annual real returns to the per-month rate runPlan asks for. */
function rmAtFrom(annual) {
  const monthly = new Float64Array(annual.length);
  for (let i = 0; i < annual.length; i++) monthly[i] = Math.pow(1 + annual[i], 1 / 12) - 1;
  const last = monthly.length - 1;
  return t => monthly[Math.min(last, (t / 12) | 0)];
}

/** The return paths a run will use, as an array of Float64Array. */
function pathsFor(o, opts) {
  const s = Object.assign({}, DEFAULTS, opts);
  const years = Math.ceil((o.horizon + 1) / 12);
  const reals = M.realSeries(s.mix).map(x => x.real);
  let ps, mode = s.mode, short = false;
  if (s.mode === 'cycles') {
    ps = cyclePaths(reals, years);
    short = ps.length === 1 && reals.length < years;
  } else {
    const rnd = mulberry32(s.seed);
    ps = [];
    for (let i = 0; i < s.paths; i++) ps.push(bootstrapPath(reals, years, Math.max(1, s.blockYears | 0), rnd));
    mode = 'bootstrap';
  }
  // The same paths are reused for every quit month and every bisection step, so
  // the per-month rate closures are built once here rather than thousands of times.
  return { paths: ps, rmAts: ps.map(rmAtFrom), years, short, mode };
}

const PCTS = [10, 25, 50, 75, 90];

/** Value at a percentile of an already-sorted array. */
function at(sorted, p) {
  if (!sorted.length) return 0;
  const i = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(i), hi = Math.ceil(i);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

/**
 * Run the plan down every path for one quit month.
 * `track` also returns the month-by-month percentile bands for the fan chart.
 */
function runPaths(o, q, useR55, opts, pre) {
  const gen = pre || pathsFor(o, opts);
  const n = gen.paths.length;
  const H = o.horizon;
  let ok = 0, bridge = 0, broke = 0;
  const failMonths = [], ends = [], lows = [];
  // [month][path] of total portfolio value, only when a fan chart is wanted.
  const want = !!(opts && opts.track);
  const grid = want ? Array.from({ length: H + 1 }, () => new Float64Array(n)) : null;

  const arg = Object.assign({}, o, { track: want, rmAt: null });
  for (let i = 0; i < n; i++) {
    arg.rmAt = gen.rmAts[i];
    const r = F.runPlan(arg, q, useR55);
    if (r.ok) {
      ok++; ends.push(r.end); lows.push(r.lowReach);  // survivors only
    } else {
      // Locked money left at the moment of failure means the plan did not run
      // out of money — it ran out of money it was allowed to touch.
      if (r.lockedAtFail > 1) bridge++; else broke++;
      failMonths.push(r.failAt);
      // Running dry 100 months early is not the same as finishing with nothing
      // left, so score it by what it would have taken to get to the end. Without
      // this, "die with zero" happily solves to "fail immediately".
      ends.push(-(H - r.failAt) * Math.max(1, o.baseM));
    }
    if (want && r.track) {
      const tr = r.track;
      const until = r.ok ? H : r.failAt;
      for (let t = 0; t <= H; t++) grid[t][i] = t <= until ? tr[t] : 0;
    }
  }

  const band = {};
  if (want) {
    for (const p of PCTS) band['p' + p] = new Float64Array(H + 1);
    const col = new Float64Array(n);
    for (let t = 0; t <= H; t++) {
      col.set(grid[t]); const sorted = Array.from(col).sort((a, b) => a - b);
      for (const p of PCTS) band['p' + p][t] = at(sorted, p);
    }
  }
  const endPcts = opts && opts.pct ? [...new Set([...PCTS, opts.pct])] : PCTS; // solveSpend can ask for any percentile
  const sortedEnds = ends.slice().sort((a, b) => a - b);
  const sortedFail = failMonths.slice().sort((a, b) => a - b);
  return {
    n, q, mode: gen.mode, short: gen.short,
    ok, fail: n - ok, rate: n ? ok / n : 0,
    failBridge: bridge, failBroke: broke,
    medianFailMonth: sortedFail.length ? at(sortedFail, 50) : null,
    earliestFailMonth: sortedFail.length ? sortedFail[0] : null,
    end: Object.fromEntries(endPcts.map(p => ['p' + p, at(sortedEnds, p)])),
    // Among the paths that made it: how low the reachable money got at its worst.
    // Mixing failures in would just re-measure the failure rate.
    lowReach: at(lows.slice().sort((a, b) => a - b), 10),
    lowReachMedian: at(lows.slice().sort((a, b) => a - b), 50),
    band,
  };
}

/**
 * Survival rate for a range of quit months. Every quit month is run down the
 * SAME set of return paths — common random numbers, so a difference between
 * two dates is a real difference and not sampling noise.
 */
function successByQuit(o, useR55, opts) {
  const s = Object.assign({}, DEFAULTS, opts);
  const pre = pathsFor(o, s);
  const from = Math.max(0, s.from || 0);
  const to = Math.min(o.horizon, s.to === undefined ? 180 : s.to);
  const step = Math.max(1, s.step || 3);
  const out = [];
  for (let q = from; q <= to; q += step) {
    const r = runPaths(o, q, useR55, Object.assign({}, s, { track: false }), pre);
    out.push({ q, rate: r.rate, n: r.n, failBridge: r.failBridge, failBroke: r.failBroke });
  }
  return { points: out, mode: pre.mode, n: pre.paths.length };
}

/**
 * What could you spend?
 *
 * Two questions with one answer each, both solved the same way — monthly
 * spending only ever makes the outcome worse, so bisection converges:
 *   target 'success' — the spend that survives `level` of the paths (0.9 = 90%).
 *   target 'end'     — the spend that leaves `endAt` at the horizon in the
 *                      `pct`th-percentile path. Set endAt to 0 and that is
 *                      "die with zero".
 */
function solveSpend(o, q, useR55, opts) {
  const s = Object.assign({ target: 'success', level: 0.9, endAt: 0, pct: 50, minRate: 0.8, tol: 5, maxIter: 24 }, DEFAULTS, opts);
  const pre = pathsFor(o, Object.assign({}, s, { paths: Math.min(s.paths, 600) }));
  const run = base => runPaths(Object.assign({}, o, { baseM: base }), q, useR55, Object.assign({}, s, { track: false }), pre);
  // Positive means this much spending is still affordable, so the answer is the
  // largest spend where it reaches zero. Both targets fall monotonically, so
  // plain bisection converges.
  const slack = base => {
    const r = run(base);
    if (s.target === 'success') return r.rate - s.level;
    // Spending to a target end balance is still subject to not blowing up on
    // the way: whichever bites first wins, and the caller is told which did.
    const byEnd = r.end['p' + s.pct] - s.endAt;
    const byRisk = (r.rate - s.minRate) * 1e6;
    return Math.min(byEnd, byRisk);
  };
  // Which limit gives way just past the answer. Comparing the two slacks can't
  // say: one is dollars and the other a share of paths.
  const boundBy = base => (run(base).end['p' + s.pct] < s.endAt ? 'end' : 'risk');

  if (slack(0) < 0) return { monthly: 0, feasible: false, rate: run(0).rate, target: s.target, n: pre.paths.length, mode: pre.mode };
  let lo = 0, hi = Math.max(1000, (o.baseM || 1000) * 4);
  for (let i = 0; i < 10 && slack(hi) > 0; i++) hi *= 2; // bracket the answer first
  for (let i = 0; i < s.maxIter && hi - lo > s.tol; i++) {
    const mid = (lo + hi) / 2;
    if (slack(mid) >= 0) lo = mid; else hi = mid;
  }
  const final = run(lo);
  return {
    monthly: lo, feasible: true, rate: final.rate, end: final.end,
    vsToday: o.baseM > 0 ? lo / o.baseM - 1 : 0,
    boundBy: s.target === 'end' ? boundBy(hi) : 'success',
    target: s.target, level: s.level, endAt: s.endAt, pct: s.pct, minRate: s.minRate,
    n: pre.paths.length, mode: pre.mode,
  };
}

const api = { DEFAULTS, PCTS, mulberry32, bootstrapPath, cyclePaths, rmAtFrom, pathsFor, runPaths, successByQuit, solveSpend, at };
root.LBTMonte = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
