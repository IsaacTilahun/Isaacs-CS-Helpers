/* Grow a decision tree by information gain on small sets of 2D points. */
const DecisionTree = (VISUALIZATIONS.DecisionTree = (() => {
  const SETS = {
    cuts: {
      label: "Two cuts are enough",
      points: [
        [1, 2, 0],
        [2, 7, 0],
        [3, 4, 0],
        [1.5, 9, 0],
        [3.5, 6, 0],
        [2.5, 1, 0],
        [6, 1, 0],
        [8, 2, 0],
        [7, 3, 0],
        [9, 1.5, 0],
        [6, 6, 1],
        [7, 8, 1],
        [8.5, 5, 1],
        [9, 8.5, 1],
        [6.5, 9, 1],
        [8, 7, 1],
      ],
    },
    slope: {
      label: "A slanted border",
      points: [
        [1, 4, 1],
        [2, 5, 1],
        [3, 6, 1],
        [4, 7, 1],
        [5, 8, 1],
        [6, 9, 1],
        [1.5, 8, 1],
        [2, 1, 0],
        [3, 2, 0],
        [4, 3, 0],
        [5, 4, 0],
        [6, 5, 0],
        [7, 6, 0],
        [8.5, 3, 0],
      ],
    },
    xor: {
      label: "Opposite corners",
      points: [
        [1, 1, 0],
        [2, 3, 0],
        [3, 2, 0],
        [4, 4, 0],
        [6, 6, 0],
        [7, 8, 0],
        [8, 7, 0],
        [9, 9, 0],
        [1, 9, 1],
        [2, 7, 1],
        [3, 8, 1],
        [4, 6, 1],
        [6, 4, 1],
        [7, 2, 1],
        [8, 3, 1],
        [9, 1, 1],
      ],
    },
  };
  const entropy = (pts) => {
    const p = pts.filter((q) => q[2]).length / pts.length;
    return p === 0 || p === 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  };
  /* Best cut on one axis. Ties go to the smallest cut. */
  const best = (pts, axis) => {
    const vals = [...new Set(pts.map((p) => p[axis]))].sort((a, b) => a - b);
    let top = null;
    for (let i = 1; i < vals.length; i++) {
      const at = (vals[i - 1] + vals[i]) / 2;
      const l = pts.filter((p) => p[axis] < at);
      const r = pts.filter((p) => p[axis] >= at);
      const gain = entropy(pts) - (l.length * entropy(l) + r.length * entropy(r)) / pts.length;
      if (!top || gain > top.gain + 1e-9) top = { axis, at, gain };
    }
    return top;
  };
  const NAME = ["across", "up"];
  const SHAPE = ["circle", "square"];
  const f = (v) => v.toFixed(2);
  const basic = (raw) =>
    SETS[raw.set] && /^[123]$/.test(raw.depth)
      ? { ok: true, input: { set: raw.set, depth: +raw.depth } }
      : { ok: false, error: "Pick a set of points and a depth." };
  return {
    colours: { active: "The question being chosen", done: "Finished (shaded: the answer is square)" },
    SETS,
    entropy,
    fields: [
      {
        name: "set",
        label: "Points",
        type: "select",
        options: Object.entries(SETS).map(([k, s]) => [k, s.label]),
      },
      {
        name: "shape",
        label: "Click adds a",
        type: "select",
        options: [
          ["0", "circle"],
          ["1", "square"],
        ],
      },
      {
        name: "depth",
        label: "Most questions in a row",
        type: "select",
        options: [
          ["1", "1"],
          ["2", "2"],
          ["3", "3"],
        ],
      },
    ],
    presets: [
      { label: "Two cuts are enough", raw: { set: "cuts", depth: "3" } },
      { label: "Only one question", raw: { set: "cuts", depth: "1" } },
      { label: "A slanted border", raw: { set: "slope", depth: "3" } },
      { label: "Opposite corners", raw: { set: "xor", depth: "2" } },
    ],
    parseInput(raw) {
      if (!raw.points) return basic(raw);
      const pts = raw.points.split(/[;\n]+/).map((p) =>
        p
          .trim()
          .split(/[\s,]+/)
          .map(Number)
      );
      if (pts.some((p) => p.length !== 3 || p.some((v) => !(v >= 0 && v <= 10))))
        return { ok: false, error: "Write each point as across, up and 0 or 1, such as 3 4 1." };
      if (pts.length < 2) return { ok: false, error: "Use at least 2 points." };
      if (pts.length > 200) return { ok: false, error: Parse.over(pts.length, 200, "points") };
      return basic(raw).ok
        ? { ok: true, input: { set: raw.set, depth: +raw.depth, points: pts } }
        : basic(raw);
    },
    generateSteps({ set, depth, points = SETS[set].points }) {
      const nodes = [];
      let now = null;
      let tries = [];
      const { steps, say } = Track(() => ({ points, nodes, now, tries }));
      const make = (pts, box, d, side) => {
        const nd = {
          id: nodes.length,
          box,
          d,
          side,
          n: [pts.filter((p) => !p[2]).length, pts.filter((p) => p[2]).length],
          bits: f(entropy(pts)),
          cut: null,
          kids: [],
          leaf: null,
        };
        nodes.push(nd);
        return nd;
      };
      const root = make(points, [0, 0, 10, 10], 0, "");
      const todo = [[root, points]];
      now = 0;
      say(
        `${root.n[0]} circles and ${root.n[1]} squares. The mix has ${f(
          entropy(points)
        )} bits of uncertainty. Find the question that removes the most.`
      );
      while (todo.length) {
        const [nd, pts] = todo.shift();
        now = nd.id;
        tries = [];
        const label = +(nd.n[1] > nd.n[0]);
        const pure = !nd.n[0] || !nd.n[1];
        const same = pts.every((p) => p[0] === pts[0][0] && p[1] === pts[0][1]);
        if (pure || same || nd.d === depth) {
          nd.leaf = label;
          const wrong = Math.min(...nd.n);
          say(
            pure
              ? `This part has only ${SHAPE[label]}s. Nothing is left to ask, so the answer here is ${SHAPE[label]}.`
              : `No more questions allowed. Answer ${
                  nd.n[0] === nd.n[1]
                    ? `${SHAPE[label]}, although it is a tie`
                    : `with the majority, ${SHAPE[label]}`
                }. That gets ${wrong} point${wrong > 1 ? "s" : ""} wrong.`
          );
          continue;
        }
        tries = [best(pts, 0), best(pts, 1)].filter(Boolean);
        const top = tries.length > 1 && tries[1].gain > tries[0].gain + 1e-9 ? tries[1] : tries[0];
        say(
          `${tries
            .map(
              (t) =>
                `Best ${t.axis ? "horizontal line: up" : "vertical line: across"} = ${t.at}, removes ${f(
                  t.gain
                )} bits`
            )
            .join(". ")}.`
        );
        nd.cut = { axis: top.axis, at: top.at };
        const [x0, y0, x1, y1] = nd.box;
        const low = pts.filter((p) => p[top.axis] < top.at);
        const high = pts.filter((p) => p[top.axis] >= top.at);
        const a = make(low, top.axis ? [x0, y0, x1, top.at] : [x0, y0, top.at, y1], nd.d + 1, "yes");
        const b = make(high, top.axis ? [x0, top.at, x1, y1] : [top.at, y0, x1, y1], nd.d + 1, "no");
        nd.kids = [a.id, b.id];
        tries = [];
        say(
          `Ask "is ${NAME[top.axis]} less than ${top.at}?"${
            top.gain < 0.05
              ? " It barely helps. Looking one question ahead, the tree cannot see what comes after it."
              : ` The sides have ${a.bits} and ${b.bits} bits. Weighted by size, that leaves ${f(
                  entropy(pts) - top.gain
                )} of ${nd.bits}.`
          }`
        );
        todo.push([a, low], [b, high]);
      }
      now = null;
      const wrong = nodes.filter((q) => q.leaf !== null).reduce((t, q) => t + q.n[1 - q.leaf], 0);
      const leaves = nodes.filter((q) => q.leaf !== null).length;
      say(
        `The tree is finished, with ${leaves} answers at the bottom. It gets ${
          wrong ? wrong : "none"
        } of the ${points.length} points wrong.`
      );
      if (set === "xor" && depth === 2 && points === SETS.xor.points)
        say(
          "Asking across < 5 first, then up < 5 on both sides, gets all 16 right. The tree missed it because that first cut alone removes 0 bits."
        );
      return steps;
    },
  };
})());
