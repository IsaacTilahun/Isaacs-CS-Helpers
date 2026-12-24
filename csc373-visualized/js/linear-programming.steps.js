/* Two-variable linear programs: cut out the region, then walk its corners. */
const LinearProgramming = (VISUALIZATIONS.LinearProgramming = (() => {
  const BIG = 1e7;
  const r2 = (v) => Math.round(v * 100) / 100;
  /* Rounding error grows with the numbers involved, and so does what counts as equal. */
  const slack = (...sizes) => 1e-9 + 1e-12 * Math.max(...sizes.map(Math.abs));
  /* Keep the part of a polygon where a x + b y <= c. */
  const clip = (poly, [a, b, c]) => {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const dp = c - a * p[0] - b * p[1];
      const dq = c - a * q[0] - b * q[1];
      const zero = slack(a * p[0], b * p[1], a * q[0], b * q[1], c);
      if (dp >= -zero) out.push(p);
      if ((dp > zero && dq < -zero) || (dp < -zero && dq > zero)) {
        const t = dp / (dp - dq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    return out.filter((p, i) => {
      const q = out[(i + 1) % out.length];
      return out.length < 2 || Math.hypot(p[0] - q[0], p[1] - q[1]) > 100 * slack(...p, ...q);
    });
  };
  const term = (a, b) => {
    const one = (k, v) => (k === 0 ? "" : `${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`);
    const x = one(a, "x");
    const y = one(b, "y");
    return (
      `${a < 0 ? "\u2212" : ""}${x}${x && y ? (b < 0 ? " \u2212 " : " + ") : b < 0 ? "\u2212" : ""}${y}` ||
      "0"
    );
  };
  return {
    colours: { active: "The best corner so far, or a new limit", error: "No largest value" },
    term,
    clip,
    fields: [
      {
        name: "goal",
        label: "Make this as large as possible",
        type: "text",
        hint: "Two whole numbers. 3 5 means 3x + 5y.",
      },
      {
        name: "rules",
        label: "Limits",
        type: "lines",
        rows: 4,
        hint: "One per line. 3 2 18 means 3x + 2y \u2264 18.",
      },
    ],
    presets: [
      { label: "Three limits", raw: { goal: "3 5", rules: "1 0 4\n0 2 12\n3 2 18" } },
      { label: "A tie along an edge", raw: { goal: "1 1", rules: "1 1 8\n1 0 6\n0 1 5" } },
      { label: "A limit that does nothing", raw: { goal: "2 1", rules: "1 1 6\n1 0 4\n0 1 9" } },
      { label: "No best answer", raw: { goal: "1 1", rules: "1 -1 3\n-1 1 4" } },
    ],
    parseInput(raw) {
      const ints = (t) =>
        String(t ?? "")
          .replace(/\u2212/g, "-")
          .trim()
          .split(/[\s,]+/)
          .filter(Boolean);
      const goal = ints(raw.goal);
      if (goal.length !== 2 || goal.some((g) => !/^-?\d{1,2}$/.test(g)))
        return { ok: false, error: "The goal needs two whole numbers from -99 to 99." };
      if (goal.every((g) => +g === 0))
        return { ok: false, error: "With 0 and 0 there is nothing to make larger." };
      const rules = [];
      for (const line of String(raw.rules ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)) {
        const p = ints(line);
        if (
          p.length !== 3 ||
          !/^-?\d{1,2}$/.test(p[0]) ||
          !/^-?\d{1,2}$/.test(p[1]) ||
          !/^\d{1,4}$/.test(p[2])
        )
          return {
            ok: false,
            error: `Cannot read "${line.slice(
              0,
              16
            )}". Use two whole numbers from -99 to 99, then a limit from 0 to 9999.`,
          };
        if (+p[0] === 0 && +p[1] === 0) return { ok: false, error: `"${line}" has no x and no y in it.` };
        rules.push(p.map(Number));
      }
      if (!rules.length) return { ok: false, error: "Enter at least one limit, such as 1 1 7." };
      return rules.length > 30
        ? { ok: false, error: Parse.over(rules.length, 30, "limits") }
        : { ok: true, input: { goal: goal.map(Number), rules } };
    },
    generateSteps({ goal, rules }) {
      let poly = [
        [0, 0],
        [BIG, 0],
        [BIG, BIG],
        [0, BIG],
      ];
      let used = [];
      let at = null;
      let best = null;
      let tie = null;
      const whole = rules.reduce(clip, poly);
      const real = whole.filter((p) => p[0] < BIG / 2 && p[1] < BIG / 2);
      const span = Math.max(1, ...real.flat()) * (real.length < whole.length ? 2.2 : 1.25);
      const { steps, say } = Track(() => ({ goal, rules, poly, used, at, best, tie, span }));
      const value = (p) => goal[0] * p[0] + goal[1] * p[1];
      const show = (p) => `(${r2(p[0])}, ${r2(p[1])})`;
      const isBakery = goal.join() === "3,5";
      say(
        isBakery
          ? `x is cakes and y is cookies. You earn 3 per cake and 5 per cookie: make ${term(
              ...goal
            )} as large as possible. Neither can be negative.`
          : `Make ${term(
              ...goal
            )} as large as possible. x and y cannot be negative, so start with this quarter of the plane.`
      );
      for (const c of rules) {
        const next = clip(poly, c);
        const same =
          next.length === poly.length &&
          next.every((p, i) => Math.hypot(p[0] - poly[i][0], p[1] - poly[i][1]) < 1e-6);
        used.push(c);
        poly = next;
        say(
          same
            ? `${term(c[0], c[1])} \u2264 ${c[2]} cuts nothing off. The other limits are already stricter.`
            : `${term(c[0], c[1])} \u2264 ${
                c[2]
              } cuts off everything beyond this line. The shaded part is still allowed.`,
          { fresh: used.length - 1 }
        );
      }
      let i = poly.findIndex((p) => p[0] < 1e-9 && p[1] < 1e-9);
      at = poly[i];
      say(
        `Every corner of the shaded part is a candidate. Start at (0, 0), where the goal is 0. The dashed line joins all points that are equally good.`
      );
      if (poly.length > 1)
        while (true) {
          const near = [poly[(i + 1) % poly.length], poly[(i + poly.length - 1) % poly.length]];
          const gain = near.map((p) => value(p) - value(at));
          const k = gain[1] > gain[0] ? 1 : 0;
          if (gain[k] <= 1e-7) break;
          i = poly.indexOf(near[k]);
          const from = value(at);
          if (near[k][0] > BIG / 2 || near[k][1] > BIG / 2) {
            say(
              "Follow this edge outward. It never ends, and the goal keeps growing. This problem has no best answer.",
              { endless: true }
            );
            return steps;
          }
          at = near[k];
          say(
            `Follow the edge to the better neighbour, ${show(at)}. The goal rises from ${r2(from)} to ${r2(
              value(at)
            )}.`
          );
        }
      best = at;
      const twin =
        poly.length > 1
          ? [poly[(i + 1) % poly.length], poly[(i + poly.length - 1) % poly.length]].find(
              (p) => Math.abs(value(p) - value(at)) < 1e-7 && p[0] < BIG / 2 && p[1] < BIG / 2
            )
          : null;
      tie = twin || null;
      say(
        twin
          ? `Neither neighbour is better. ${show(
              twin
            )} is just as good, and so is every point between them, but a corner is still among the best.`
          : `Neither neighbour is better, so ${show(at)} is the best point, with ${r2(
              value(at)
            )}. Move the dashed line any further and it leaves the shaded part.`
      );
      return steps;
    },
  };
})());
