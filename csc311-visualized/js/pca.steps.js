/* Turn a line through the data until it keeps the most spread. */
const Pca = (VISUALIZATIONS.Pca = (() => {
  const SETS = {
    long: {
      label: "A long cloud",
      pts: [
        [2, 1.5],
        [3, 3],
        [4, 3],
        [4.5, 4.5],
        [5.5, 4],
        [6, 5.5],
        [7, 5],
        [7.5, 6.5],
        [8.5, 6],
        [9, 7.5],
      ],
    },
    round: {
      label: "A round cloud",
      pts: [
        [8, 5],
        [7.1, 7.1],
        [5, 8],
        [2.9, 7.1],
        [2, 5],
        [2.9, 2.9],
        [5, 2],
        [7.1, 2.9],
      ],
    },
    off: {
      label: "Not centred",
      pts: [
        [6, 9],
        [6.5, 8.5],
        [7, 7.5],
        [7.5, 7.5],
        [8, 6.5],
        [8.5, 6],
        [9, 5],
        [9.5, 5],
      ],
    },
  };
  const stats = (pts, centre) => {
    const n = pts.length;
    const mx = centre ? pts.reduce((t, p) => t + p[0], 0) / n : 0;
    const my = centre ? pts.reduce((t, p) => t + p[1], 0) / n : 0;
    let a = 0;
    let b = 0;
    let c = 0;
    for (const [x, y] of pts)
      (a += (x - mx) ** 2 / n), (b += ((x - mx) * (y - my)) / n), (c += (y - my) ** 2 / n);
    return { mx, my, a, b, c };
  };
  const spread = ({ a, b, c }, th) =>
    a * Math.cos(th) ** 2 + 2 * b * Math.cos(th) * Math.sin(th) + c * Math.sin(th) ** 2;
  return {
    colours: { active: "The best direction so far" },
    SETS,
    spread,
    fields: [
      {
        name: "set",
        label: "Points",
        type: "select",
        options: Object.entries(SETS).map(([k, s]) => [k, s.label]),
      },
      {
        name: "centre",
        label: "Centre the data first",
        type: "select",
        options: [
          ["yes", "Yes"],
          ["no", "No, a common mistake"],
        ],
      },
    ],
    presets: [
      { label: "A long cloud", raw: { set: "long", centre: "yes" } },
      { label: "A round cloud", raw: { set: "round", centre: "yes" } },
      { label: "Forgetting to centre", raw: { set: "off", centre: "no" } },
      { label: "Centring it", raw: { set: "off", centre: "yes" } },
    ],
    parseInput: (raw) =>
      raw.pts && raw.pts.length > 200
        ? { ok: false, error: Parse.over(raw.pts.length, 200, "points") }
        : SETS[raw.set]
        ? {
            ok: true,
            input: { set: raw.set, centre: raw.centre !== "no", pts: raw.pts || SETS[raw.set].pts },
          }
        : { ok: false, error: "Pick a set of points." },
    generateSteps({ set, centre, pts = SETS[set].pts }) {
      const st = stats(pts, centre);
      const whole = st.a + st.c || 1;
      let th = null;
      let best = null;
      let gaps = false;
      let flat = false;
      let about = [st.mx, st.my];
      const tried = [];
      const { steps, say } = Track(() => ({ pts, th, best, gaps, flat, about, tried, centre }));
      const measure = centre ? "spread" : "squared distance from (0, 0)";
      const pct = (t) => Math.round((100 * spread(st, t)) / whole);
      const deg = (t) => Math.round((t * 180) / Math.PI);
      about = null;
      say("Each point has two numbers. Which single direction describes them best?");
      about = [st.mx, st.my];
      say(
        centre
          ? "First find the middle of the points. The line will turn around it."
          : "Skip the middle, and turn the line around the corner (0, 0) instead. This is the mistake."
      );
      for (const d of [0, 45, 90, 135]) {
        th = (d * Math.PI) / 180;
        gaps = true;
        tried.push([d, pct(th)]);
        say(
          d === 0
            ? `Try a flat line. Drop every point onto it: the marks on the line keep ${pct(
                th
              )}% of the ${measure}, and the gaps lose the rest.`
            : `Turn it to ${d}\u00b0. Now it keeps ${pct(th)}%.`
        );
      }
      th = 0.5 * Math.atan2(2 * st.b, st.a - st.c);
      if (th < 0) th += Math.PI;
      const even = Math.hypot(st.a - st.c, 2 * st.b) / whole < 0.02;
      best = pct(th);
      const true_ = stats(pts, true);
      if (even)
        say(
          "Every direction keeps about half. The cloud is round, so no direction is special and PCA does not help here."
        );
      else {
        say(
          `The best angle is ${deg(th)}\u00b0. It keeps ${best}% ${
            centre
              ? "of the spread, and the gaps are as short as they can be"
              : "of the squared distance from (0, 0), and that is the wrong thing to measure"
          }.`
        );
        flat = true;
        gaps = false;
        const real = Math.round((100 * spread(true_, th)) / (true_.a + true_.c || 1));
        say(
          centre
            ? "This is the first principal component. Keep one number per point, its place on the line, instead of two."
            : `On the line the points are squeezed together. It points at the cloud, not along it, and keeps only ${real}% of the real spread.`
        );
      }
      return steps;
    },
  };
})());
