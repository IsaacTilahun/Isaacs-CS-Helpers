/* Classify one new point by a vote of its k nearest neighbours. */
const Knn = (VISUALIZATIONS.Knn = (() => {
  /* The points people start with. One circle sits deep inside the square side: the noise. */
  const START = [
    "1 2 circle, 2 4 circle, 2.5 1.5 circle, 3 6 circle, 3.5 3 circle, 1.5 7.5 circle, 4.5 1 circle",
    "1 5.5 circle, 4.2 4.8 circle, 7.8 6.2 circle, 6 8 square, 7 5 square, 8.5 7.5 square, 9 4 square",
    "6.8 6.9 square, 8.8 5.8 square, 7.5 9 square, 5.6 6.3 square, 8 2.5 square, 5 9 square",
  ]
    .join(", ")
    .replaceAll(", ", "\n");

  /** The same points with five of the ten circles gone, so squares are the bigger class. */
  const FEWER = ["2 4", "3 6", "1.5 7.5", "4.5 1", "1 5.5"].reduce(
    (points, gone) => points.replace(`${gone} circle\n`, ""),
    START
  );

  /** Reads lines like "2 4 circle". A point is [x, y, 0 for circle or 1 for square]. */
  const readPoints = (text) => {
    const lines = String(text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { error: "There should be at least one point." };
    if (lines.length > 200) return { error: Parse.over(lines.length, 200, "points") };
    const points = [];
    for (const line of lines) {
      const m = line.match(/^(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(circle|square)$/i);
      if (!m || +m[1] > 10 || +m[2] > 10)
        return { error: `"${line.slice(0, 24)}": write two numbers up to 10 and a shape, like 2 4 circle.` };
      points.push([+m[1], +m[2], /square/i.test(m[3]) ? 1 : 0]);
    }
    return { points };
  };
  /** The k nearest points, nearest first, as { i: which point, d: how far }. */
  const nearest = (points, x, y, k) =>
    points
      .map(([a, b], i) => ({ i, d: Math.hypot(a - x, b - y) }))
      .sort((p, q) => p.d - q.d || p.i - q.i)
      .slice(0, k);
  const vote = (points, near) => {
    const squares = near.filter((p) => points[p.i][2]).length;
    return squares * 2 === near.length ? points[near[0].i][2] : +(squares * 2 > near.length);
  };
  const classify = (points, x, y, k) => vote(points, nearest(points, x, y, k));
  const NAMES = ["circle", "square"];
  return {
    colours: { active: "The nearest neighbours, and the winner" },
    classify,
    readPoints,
    fields: [
      {
        name: "k",
        label: "k, how many neighbours vote",
        type: "text",
        numeric: true,
        hint: "No more than the number of points.",
      },
      { name: "x", label: "New point, across", type: "text", hint: "0 to 10." },
      { name: "y", label: "New point, up", type: "text", hint: "0 to 10." },
      {
        name: "points",
        label: "All points",
        type: "lines",
        rows: 8,
        hint: "On each line: across, up, and circle or square.",
      },
    ],
    presets: [
      { label: "k = 1", raw: { k: "1", x: "7.8", y: "5.8", points: START } },
      { label: "k = 5", raw: { k: "5", x: "7.8", y: "5.8", points: START } },
      { label: "k = 13, too many voters", raw: { k: "13", x: "2", y: "3", points: FEWER } },
      { label: "A tied vote", raw: { k: "2", x: "5", y: "5.7", points: START } },
    ],
    parseInput(raw) {
      const { points, error } = readPoints(raw.points);
      if (error) return { ok: false, error };
      const k = Parse.whole(raw.k, { name: "k", lo: 1, hi: 200 });
      if (k.error) return { ok: false, error: k.error };
      const num = (t) => (/^\d+(\.\d+)?$/.test(String(t ?? "").trim()) && +t <= 10 ? +t : null);
      const x = num(raw.x);
      const y = num(raw.y);
      return x === null || y === null
        ? { ok: false, error: "The new point needs two numbers from 0 to 10." }
        : { ok: true, input: { k: Math.min(k.value, points.length), x, y, points } };
    },
    generateSteps({ k, x, y, points }) {
      const near = nearest(points, x, y, k);
      const votes = [0, 0];
      let shown = [];
      let result = null;
      let map = false;
      const { steps, say } = Track(() => ({ x, y, k, points, shown, votes, result, map }));
      say("The \u2715 is new. Is it a circle or a square? Look at the points around it.");
      const add = (p) => {
        shown.push(p);
        votes[points[p.i][2]]++;
      };
      const one = Math.min(k, 7);
      near.slice(0, one).forEach((p, j) => {
        add(p);
        say(
          `${j ? `Neighbour ${j + 1}` : "The nearest point"} is a ${
            NAMES[points[p.i][2]]
          }, at distance ${p.d.toFixed(1)}.`
        );
      });
      if (k > one) {
        near.slice(one).forEach(add);
        say(`Then the next ${k - one}. The circle now holds all ${k} neighbours.`);
      }
      result = vote(points, near);
      const [a, b] = votes;
      say(
        a === b
          ? `The vote is tied, ${a} to ${b}. The nearest neighbour breaks the tie: ${NAMES[result]}.`
          : `The vote is ${Math.max(a, b)} to ${Math.min(a, b)}, so the new point is a ${NAMES[result]}.`
      );
      map = true;
      say(
        k === 1
          ? "The shaded area is where the answer would be square. With k = 1, a single odd point gets an island of its own, even if it is only noise."
          : k === 2
          ? "The shaded area means square. With k = 2 every tie goes to the nearest point, so this is the same map as k = 1. Odd values of k avoid ties."
          : k <= 9
          ? "The shaded area is where the answer would be square. A single odd point is outvoted now."
          : "The shaded area is where the answer would be square. The larger k is, the more the bigger class wins, even far from its own points."
      );
      return steps;
    },
  };
})());
