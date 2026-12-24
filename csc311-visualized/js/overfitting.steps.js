/* Polynomials of rising degree on one noisy curve. */
const Overfitting = (VISUALIZATIONS.Overfitting = (() => {
  const truth = (x) => Math.sin(1.5 * Math.PI * x) * 0.8 + 0.3 * x; // x from -1 to 1
  const rng = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const sample = (n, seed, shift) => {
    const r = rng(seed);
    return Array.from({ length: n }, (_, i) => {
      const x = -1 + (2 * (i + shift)) / n;
      const z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
      return [x, truth(x) + 0.22 * z];
    });
  };
  /** Reads lines like "0.2 -1.5". */
  const readPoints = (text) => {
    const lines = String(text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 200) return { error: Parse.over(lines.length, 200, "points") };
    const points = lines.map((l) => l.split(/[\s,]+/).map(Number));
    const odd = points.findIndex((p) => p.length !== 2 || !(Math.abs(p[0]) <= 1) || !(Math.abs(p[1]) <= 1.7));
    return odd < 0
      ? { points }
      : { error: `"${lines[odd].slice(0, 20)}": write across (-1 to 1) and up (-1.7 to 1.7), like 0.2 -1.5` };
  };
  const cheb = (x, d) => {
    const t = [1, x];
    for (let i = 2; i <= d; i++) t.push(2 * x * t[i - 1] - t[i - 2]);
    return t.slice(0, d + 1);
  };
  /* Least squares by Gram-Schmidt on Chebyshev columns, which stays accurate at high degree. */
  const fit = (pts, d) => {
    const A = pts.map(([x]) => cheb(x, d));
    const Q = [];
    const R = [];
    const m = pts.length;
    for (let j = 0; j <= d; j++) {
      let v = A.map((r) => r[j]);
      const row = Array(d + 1).fill(0);
      for (let pass = 0; pass < 2; pass++)
        Q.forEach((q, i) => {
          const c = q.reduce((t, x, k) => t + x * v[k], 0);
          row[i] += c;
          v = v.map((x, k) => x - c * q[k]);
        });
      const len = Math.hypot(...v);
      row[j] = len;
      Q.push(v.map((x) => x / len));
      R.push(row);
    }
    const y = Q.map((q) => q.reduce((t, x, k) => t + x * pts[k][1], 0));
    const w = Array(d + 1).fill(0);
    for (let j = d; j >= 0; j--) {
      let t = y[j];
      for (let k = j + 1; k <= d; k++) t -= R[k][j] * w[k];
      w[j] = t / R[j][j];
    }
    return m && w;
  };
  const at = (w, x) => cheb(x, w.length - 1).reduce((t, c, i) => t + c * w[i], 0);
  const mse = (w, pts) => pts.reduce((t, [x, y]) => t + (at(w, x) - y) ** 2, 0) / pts.length;
  return {
    colours: { active: "The fitted curve, and its error on new points" },
    fit,
    at,
    sample,
    fields: [
      { name: "n", label: "Training points", type: "text", numeric: true, hint: "10 to 40." },
      {
        name: "seed",
        label: "Which random points",
        type: "text",
        numeric: true,
        hint: "Any number from 1 to 99.",
      },
      {
        name: "extra",
        label: "Points of your own",
        type: "lines",
        hint: "On each line: across from -1 to 1, and up from -1.7 to 1.7.",
      },
    ],
    presets: [
      { label: "10 points", raw: { n: "10", seed: "69", extra: "" } },
      { label: "40 points", raw: { n: "40", seed: "7", extra: "" } },
      { label: "10 other points", raw: { n: "10", seed: "3", extra: "" } },
      { label: "One wild point", raw: { n: "10", seed: "7", extra: "0.2 -1.5" } },
    ],
    parseInput(raw) {
      const n = Parse.whole(raw.n, { name: "The number of points", lo: 10, hi: 40 });
      const seed = Parse.whole(raw.seed, { name: "The random number", lo: 1, hi: 99 });
      const extra = readPoints(raw.extra);
      const error = n.error || seed.error || extra.error;
      return error
        ? { ok: false, error }
        : { ok: true, input: { n: n.value, seed: seed.value, extra: extra.points } };
    },
    generateSteps({ n, seed, extra = [] }) {
      const train = [...sample(n, seed, 0.5), ...extra];
      const val = sample(12, seed + 500, 0.3);
      const errors = [];
      let w = null;
      let best = null;
      const { steps, say } = Track(() => ({ train, own: extra.length, val, w, errors, best }));
      say(
        `Fit a curve to the ${train.length} solid points. The hollow ones are kept aside, to check the curve on points it has never seen.`
      );
      const show = (v) => (v < 0.001 ? "almost 0" : v > 100 ? "over 100" : v.toFixed(3));
      for (let d = 1; d <= 9; d++) {
        w = fit(train, d);
        errors.push([mse(w, train), mse(w, val)]);
        const [t, v] = errors.at(-1);
        const pv = d > 1 ? errors.at(-2)[1] : null;
        say(
          d === 1
            ? `Degree 1 is a straight line. Training error ${show(t)}, validation error ${show(
                v
              )}. Both are high, because a line cannot follow the curve. This is underfitting.`
            : `Degree ${d}. Training error ${show(t)}, validation error ${show(v)}. ${
                v < pv
                  ? "Both kinds of points agree that this is better."
                  : "Better on the points it saw, worse on the ones it did not."
              }`.replace(
                d > 1 && errors.at(-2)[0] - t < 0.0005 && v >= pv
                  ? "Better on the points it saw, worse on the ones it did not."
                  : "\u0000",
                "The extra freedom bought nothing."
              )
        );
      }
      best = errors.reduce((b, e, i) => (e[1] < errors[b][1] ? i : b), 0) + 1;
      w = fit(train, best);
      say(
        `Choose degree ${best}, where the validation error is lowest. ${
          n >= 40 && !extra.length && errors[8][1] < 2 * errors[best - 1][1]
            ? "With this many points, even degree 9 stays close. More data is a cure for overfitting."
            : best < 9
            ? "Going by training error alone, you would have picked degree 9."
            : ""
        }`.trim()
      );
      return steps;
    },
  };
})());
