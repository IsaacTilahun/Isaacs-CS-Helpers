/* k-means: assignment and update steps until nothing changes. No DOM. */
const KMeans = (VISUALIZATIONS.KMeans = (() => {
  const parsePairs = (text, what, lo, hi) => {
    const out = [];
    for (const p of String(text ?? "")
      .split(/[\n;]+/)
      .map((x) => x.trim())
      .filter(Boolean)) {
      const m = p.match(/^(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)$/);
      if (!m) return { error: `"${p}" in the ${what} should be two numbers, like: 3 7` };
      if (+m[1] > 10 || +m[2] > 10) return { error: `(${m[1]}, ${m[2]}) is off the chart. Use 0 to 10.` };
      out.push([+m[1], +m[2]]);
    }
    if (out.length < lo || out.length > hi)
      return { error: `That is ${out.length} ${what}. Use ${lo} to ${hi}.` };
    return { out };
  };
  const parseInput = (raw) => {
    const points = parsePairs(raw.points, "points", 1, 200);
    if (points.error) return { ok: false, error: points.error };
    const centres = parsePairs(raw.centres, "centres", 1, 8);
    if (centres.error) return { ok: false, error: centres.error };
    if (centres.out.length > points.out.length)
      return {
        ok: false,
        error: "There are more centres than points, so some clusters would have to be empty.",
      };
    return { ok: true, input: { points: points.out, centres: centres.out } };
  };

  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  const assign = (points, centres) =>
    points.map((p) =>
      centres.reduce((best, c, j) => (d2(p, c) < d2(p, centres[best]) - 1e-12 ? j : best), 0)
    );
  const update = (points, owner, centres) =>
    centres.map((c, j) => {
      const mine = points.filter((_, i) => owner[i] === j);
      return mine.length ? [0, 1].map((a) => mine.reduce((t, p) => t + p[a], 0) / mine.length) : c;
    });
  const cost = (points, owner, centres) => points.reduce((t, p, i) => t + d2(p, centres[owner[i]]), 0);

  const solve = (points, centres) => {
    let owner = null;
    for (;;) {
      const next = assign(points, centres);
      if (owner && next.every((o, i) => o === owner[i])) return cost(points, owner, centres);
      owner = next;
      centres = update(points, owner, centres);
    }
  };
  /* The cheapest result over many starts: every set of k points if there are few, otherwise 300 spread-out sets. */
  const bestKnown = (points, k) => {
    let best = Infinity;
    let sets = 1;
    for (let i = 0; i < k; i++) sets *= (points.length - i) / (i + 1);
    if (sets > 5000) {
      for (let t = 0; t < 300; t++) {
        const from = Math.floor((t * points.length) / 300);
        const stride = 1 + (t % Math.floor(points.length / k));
        best = Math.min(
          best,
          solve(
            points,
            Array.from({ length: k }, (_, j) => points[(from + j * stride) % points.length])
          )
        );
      }
      return best;
    }
    const pick = (from, chosen) => {
      if (chosen.length === k) return void (best = Math.min(best, solve(points, chosen)));
      for (let i = from; i <= points.length - (k - chosen.length); i++) pick(i + 1, [...chosen, points[i]]);
    };
    pick(0, []);
    return best;
  };

  const generateSteps = ({ points, centres: start }) => {
    const steps = [];
    const k = start.length;
    let centres = start.map((c) => c.slice());
    let owner = points.map(() => null);
    let previous = null;
    let round = 0;
    const f = (v) => v.toFixed(1);
    const price = () => (owner[0] === null ? null : cost(points, owner, centres));
    const push = (phase, codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          points,
          centres: centres.map((c) => c.slice()),
          previous,
          owner: owner.slice(),
          changed: [],
          phase,
          round,
          cost: price(),
          best: null,
          ...more,
        },
      });

    push(
      "start",
      1,
      `There are ${points.length} points and ${k} centre${
        k === 1 ? "" : "s"
      }. No point belongs to a cluster yet.`
    );
    for (;;) {
      round++;
      previous = null;
      const next = assign(points, centres);
      const changed = next.map((o, i) => (o !== owner[i] ? i : -1)).filter((i) => i >= 0);
      const first = owner[0] === null;
      owner = next;
      if (!changed.length) {
        push(
          "assign",
          3,
          "Assign again. Every point is already with its nearest centre, so nothing changes and the algorithm stops."
        );
        break;
      }
      push(
        "assign",
        3,
        `Assign: ${
          first
            ? "give every point to its nearest centre"
            : `${changed.length} point${
                changed.length === 1 ? " is" : "s are"
              } now closer to a different centre and switch${changed.length === 1 ? "es" : ""}`
        }. The cost is ${f(price())}.`,
        { changed: first ? [] : changed }
      );
      previous = centres.map((c) => c.slice());
      centres = update(points, owner, centres);
      const empty = centres.map((_, j) => j).filter((j) => !owner.includes(j));
      const moved = centres.some((c, j) => d2(c, previous[j]) > 1e-12);
      push(
        "update",
        4,
        moved
          ? `Update: move each centre to the average position of its points. The cost falls to ${f(
              price()
            )}.${empty.length ? ` Centre ${empty[0] + 1} has no points and stays put.` : ""}`
          : `Update: every centre is already at the average of its points. The cost stays at ${f(price())}.`
      );
    }
    previous = null;
    const mine = price();
    const best = Math.min(mine, bestKnown(points, k));
    push(
      "end",
      5,
      mine - best < 0.05
        ? `Finished with a cost of ${f(mine)}. No other start tried with ${k} centre${
            k === 1 ? "" : "s"
          } does better.${
            k < 4 && points.length > 2 * k
              ? ` With ${k + 1} centres the cost could be ${f(bestKnown(points, k + 1))}.`
              : ""
          }`
        : `Finished with a cost of ${f(mine)}, but a different start reaches ${f(
            best
          )}. The centres have settled into a poor local optimum.`,
      { best }
    );
    return steps;
  };

  const blobs = "1 8\n2 9\n2 7.5\n1.5 6.8\n7.5 8.5\n8.5 9\n8 7.4\n9 8\n4 1.5\n5 2.5\n5.5 1\n6 2";
  const pairs = "1 9\n2 9\n1 8\n2 8\n1 2\n2 2\n1 1\n2 1\n8 5.5\n9 5.5\n8 4.5\n9 4.5";
  return {
    colours: { active: "Changed in this step", error: "Finished, but not the best" },
    pseudocode: [
      "place k centres",
      "repeat:",
      "  assign each point to its nearest centre",
      "  move each centre to the mean of its points",
      "until no point changes cluster",
    ],
    fields: [
      {
        name: "centres",
        label: "Starting centres",
        type: "lines",
        rows: 3,
        hint: "One x y pair per line, up to 8.",
      },
      {
        name: "points",
        label: "Points",
        type: "lines",
        rows: 6,
        hint: "One x y pair per line, from 0 to 10.",
      },
    ],
    presets: [
      { label: "Clear clusters", raw: { points: blobs, centres: "2 2\n5 5\n8 4" } },
      { label: "Bad start", raw: { points: pairs, centres: "1.5 5\n8 8\n8 2" } },
      { label: "Same points, good start", raw: { points: pairs, centres: "3 8\n3 2\n7 5" } },
      { label: "Too few centres", raw: { points: blobs, centres: "5 2\n5 8" } },
    ],
    parseInput,
    generateSteps,
    d2,
    cost,
    bestKnown,
  };
})());
