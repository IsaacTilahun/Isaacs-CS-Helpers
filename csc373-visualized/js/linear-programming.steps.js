/* Two-variable linear programs: cut out the region, then walk its corners. */
const LinearProgramming = (VISUALIZATIONS.LinearProgramming = (() => {
  const BIG = 1e4, r2 = (v) => Math.round(v * 100) / 100;
  /* Keep the part of a polygon where a x + b y <= c. */
  const clip = (poly, [a, b, c]) => {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = c - a * p[0] - b * p[1], dq = c - a * q[0] - b * q[1];
      if (dp >= -1e-9) out.push(p);
      if ((dp > 1e-9 && dq < -1e-9) || (dp < -1e-9 && dq > 1e-9)) { const t = dp / (dp - dq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
    });
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return out.length < 2 || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
  };
  const term = (a, b) => {
    const one = (k, v) => (k === 0 ? "" : `${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`), x = one(a, "x"), y = one(b, "y");
    return `${a < 0 ? "\u2212" : ""}${x}${x && y ? (b < 0 ? " \u2212 " : " + ") : b < 0 ? "\u2212" : ""}${y}` || "0";
  };
  return {
    id: "linear-programming",
    term,
    fields: [
      { name: "goal", label: "Make this as large as possible", type: "text", hint: "Two whole numbers. 3 5 means 3x + 5y." },
      { name: "rules", label: "Limits", type: "lines", rows: 4, hint: "One per line. 3 2 18 means 3x + 2y \u2264 18. Up to 5." },
    ],
    presets: [
      { label: "Three limits", raw: { goal: "3 5", rules: "1 0 4\n0 2 12\n3 2 18" } },
      { label: "A tie along an edge", raw: { goal: "1 1", rules: "1 1 8\n1 0 6\n0 1 5" } },
      { label: "A limit that does nothing", raw: { goal: "2 1", rules: "1 1 6\n1 0 4\n0 1 9" } },
      { label: "No best answer", raw: { goal: "1 1", rules: "1 -1 3\n-1 1 4" } },
    ],
    parseInput(raw) {
      const ints = (t) => String(t ?? "").replace(/\u2212/g, "-").trim().split(/[\s,]+/).filter(Boolean);
      const goal = ints(raw.goal);
      if (goal.length !== 2 || goal.some((g) => !/^-?\d$/.test(g))) return { ok: false, error: "The goal needs two whole numbers from -9 to 9." };
      if (goal.every((g) => +g === 0)) return { ok: false, error: "With 0 and 0 there is nothing to make larger." };
      const rules = [];
      for (const line of String(raw.rules ?? "").split("\n").map((l) => l.trim()).filter(Boolean)) {
        const p = ints(line);
        if (p.length !== 3 || !/^-?\d$/.test(p[0]) || !/^-?\d$/.test(p[1]) || !/^\d{1,2}$/.test(p[2])) return { ok: false, error: `Cannot read "${line.slice(0, 16)}". Use two numbers from -9 to 9, then a limit from 0 to 99.` };
        if (+p[0] === 0 && +p[1] === 0) return { ok: false, error: `"${line}" has no x and no y in it.` };
        rules.push(p.map(Number));
      }
      return rules.length && rules.length <= 5 ? { ok: true, input: { goal: goal.map(Number), rules } } : { ok: false, error: "Enter 1 to 5 limits." };
    },
    generateSteps({ goal, rules }) {
      let poly = [[0, 0], [BIG, 0], [BIG, BIG], [0, BIG]], used = [], at = null, best = null, tie = null;
      const whole = rules.reduce(clip, poly);
      const real = whole.filter((p) => p[0] < BIG / 2 && p[1] < BIG / 2), span = Math.max(1, ...real.flat()) * (real.length < whole.length ? 2.2 : 1.25);
      const { steps, say } = Track(() => ({ goal, rules, poly, used, at, best, tie, span }));
      const value = (p) => goal[0] * p[0] + goal[1] * p[1], show = (p) => `(${r2(p[0])}, ${r2(p[1])})`;
      say(`Make ${term(...goal)} as large as possible. x and y cannot be negative, so start with this quarter of the plane.`);
      for (const c of rules) {
        const next = clip(poly, c), same = next.length === poly.length && next.every((p, i) => Math.hypot(p[0] - poly[i][0], p[1] - poly[i][1]) < 1e-6);
        used.push(c);
        poly = next;
        say(same ? `${term(c[0], c[1])} \u2264 ${c[2]} cuts nothing off. The other limits are already stricter.` : `${term(c[0], c[1])} \u2264 ${c[2]} cuts off everything beyond this line. The shaded part is still allowed.`, { fresh: used.length - 1 });
      }
      let i = poly.findIndex((p) => p[0] < 1e-9 && p[1] < 1e-9);
      at = poly[i];
      say(`Every corner of the shaded part is a candidate. Start at (0, 0), where the goal is 0. The dashed line joins all points that are equally good.`);
      if (poly.length > 1) while (true) {
        const near = [poly[(i + 1) % poly.length], poly[(i + poly.length - 1) % poly.length]], gain = near.map((p) => value(p) - value(at));
        const k = gain[1] > gain[0] ? 1 : 0;
        if (gain[k] <= 1e-7) break;
        i = poly.indexOf(near[k]);
        const from = value(at);
        if (near[k][0] > BIG / 2 || near[k][1] > BIG / 2) { say("Follow the edge upward. It never ends, and the goal keeps growing. This problem has no best answer.", { endless: true }); return steps; }
        at = near[k];
        say(`Follow the edge to the better neighbour, ${show(at)}. The goal rises from ${r2(from)} to ${r2(value(at))}.`);
      }
      best = at;
      const twin = poly.length > 1 ? [poly[(i + 1) % poly.length], poly[(i + poly.length - 1) % poly.length]].find((p) => Math.abs(value(p) - value(at)) < 1e-7 && p[0] < BIG / 2 && p[1] < BIG / 2) : null;
      tie = twin || null;
      say(twin ? `Neither neighbour is better. ${show(twin)} is just as good, and so is every point between them, but a corner is still among the best.` : `Neither neighbour is better, so ${show(at)} is the best point, with ${r2(value(at))}. Move the dashed line any further and it leaves the shaded part.`);
      return steps;
    },
  };
})());
