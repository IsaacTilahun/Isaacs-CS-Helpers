/* Small helpers for the live controls in js/*.live.js. No DOM. */
const Live = {
  words: (t) => String(t ?? "").trim().split(/[\s,]+/).filter(Boolean),
  rows: (t) => String(t ?? "").split("\n").map((l) => l.trim()).filter(Boolean),
  without: (list, i) => list.filter((_, j) => j !== +i),
  swap: (list, i, j) => { const a = list.slice(); [a[i], a[j]] = [a[j], a[i]]; return a; },
  int: (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)),
  one: (list) => list[Math.floor(Math.random() * list.length)],
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Live.int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  /** n different whole numbers in random order. */
  distinct(n, lo = 1, hi = 99, not = []) {
    const s = new Set();
    while (s.size < n) { const v = Live.int(lo, hi); if (!not.includes(v)) s.add(v); }
    return [...s];
  },
  /** Add the edge if it is missing, remove it if it is there. */
  /**
   * Add one more item to a list of moves, after the ones already on screen.
   * Stepping back first and then adding starts a new branch from that step.
   * make(raw, items) puts the list into the input. tail is the number of
   * closing steps after the last move. idle is said when the move does nothing.
   */
  grow(viz, raw, ctx, { items, make, tail = 1, idle }, item) {
    const len = (list) => {
      const r = viz.parseInput(make(raw, list));
      return r.ok ? viz.generateSteps(r.input).length : list.length ? 0 : tail + 1;
    };
    let kept = items;
    if (ctx.i < ctx.steps.length - 1 - tail) for (let n = 0; n <= items.length; n++) {
      kept = items.slice(0, n);
      if (len(kept) - 1 - tail >= ctx.i) break;
    }
    const next = [...kept, item];
    return idle && kept.length && len(next) === len(kept) ? idle : make(raw, next);
  },
  toggle(list, item) { return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]; },
};
