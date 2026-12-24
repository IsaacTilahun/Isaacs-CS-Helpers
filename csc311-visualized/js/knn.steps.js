/* Classify one new point by a vote of its k nearest neighbours. */
const Knn = (VISUALIZATIONS.Knn = (() => {
  // [x, y, class]. One round point sits deep inside the square side: the noise.
  const POINTS = [
    [1, 2, 0],
    [2, 4, 0],
    [2.5, 1.5, 0],
    [3, 6, 0],
    [3.5, 3, 0],
    [1.5, 7.5, 0],
    [4.5, 1, 0],
    [1, 5.5, 0],
    [4.2, 4.8, 0],
    [7.8, 6.2, 0],
    [6, 8, 1],
    [7, 5, 1],
    [8.5, 7.5, 1],
    [9, 4, 1],
    [6.8, 6.9, 1],
    [8.8, 5.8, 1],
    [7.5, 9, 1],
    [5.6, 6.3, 1],
    [8, 2.5, 1],
    [5, 9, 1],
  ];
  const ranked = (x, y) =>
    POINTS.map(([a, b], i) => ({ i, d: Math.hypot(a - x, b - y) })).sort((p, q) => p.d - q.d || p.i - q.i);
  const vote = (near) => {
    const n = near.filter((p) => POINTS[p.i][2] === 1).length;
    return n * 2 === near.length ? POINTS[near[0].i][2] : +(n * 2 > near.length);
  };
  const classify = (x, y, k) => vote(ranked(x, y).slice(0, k));
  const NAMES = ["circle", "square"];
  return {
    colours: { active: "The nearest neighbours, and the winner" },
    POINTS,
    classify,
    fields: [
      { name: "k", label: "k, how many neighbours vote", type: "text", numeric: true, hint: "1 to 20." },
      { name: "x", label: "New point, across", type: "text", hint: "0 to 10." },
      { name: "y", label: "New point, up", type: "text", hint: "0 to 10." },
    ],
    presets: [
      { label: "k = 1", raw: { k: "1", x: "7.8", y: "5.8" } },
      { label: "k = 5", raw: { k: "5", x: "7.8", y: "5.8" } },
      { label: "k = 19, nearly everyone", raw: { k: "19", x: "2", y: "3" } },
      { label: "A tied vote", raw: { k: "2", x: "5", y: "5.7" } },
    ],
    parseInput(raw) {
      const k = Parse.whole(raw.k, { name: "k", lo: 1, hi: POINTS.length });
      if (k.error) return { ok: false, error: k.error };
      const num = (t) => (/^\d+(\.\d+)?$/.test(String(t ?? "").trim()) && +t <= 10 ? +t : null);
      const x = num(raw.x);
      const y = num(raw.y);
      return x === null || y === null
        ? { ok: false, error: "The new point needs two numbers from 0 to 10." }
        : { ok: true, input: { k: k.value, x, y } };
    },
    generateSteps({ k, x, y }) {
      const near = ranked(x, y).slice(0, k);
      const votes = [0, 0];
      let shown = [];
      let result = null;
      let map = false;
      const { steps, say } = Track(() => ({ x, y, k, shown, votes, result, map }));
      say("The \u2715 is new. Is it a circle or a square? Look at the points around it.");
      const add = (p) => {
        shown.push(p);
        votes[POINTS[p.i][2]]++;
      };
      const one = Math.min(k, 7);
      near.slice(0, one).forEach((p, j) => {
        add(p);
        say(
          `${j ? `Neighbour ${j + 1}` : "The nearest point"} is a ${
            NAMES[POINTS[p.i][2]]
          }, at distance ${p.d.toFixed(1)}.`
        );
      });
      if (k > one) {
        near.slice(one).forEach(add);
        say(`Then the next ${k - one}. The circle now holds all ${k} neighbours.`);
      }
      result = vote(near);
      const [a, b] = votes;
      say(
        a === b
          ? `The vote is tied, ${a} to ${b}. The nearest neighbour breaks the tie: ${NAMES[result]}.`
          : `The vote is ${Math.max(a, b)} to ${Math.min(a, b)}, so the new point is a ${NAMES[result]}.`
      );
      map = true;
      say(
        k === 1
          ? "The shaded area is where the answer would be square. With k = 1, one odd point gets an island of its own."
          : k <= 9
          ? "The shaded area is where the answer would be square. The odd point is outvoted now."
          : "The shaded area is where the answer would be square. With so many voters, only the bigger class matters."
      );
      return steps;
    },
  };
})());
