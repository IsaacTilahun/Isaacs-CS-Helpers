/* Disjoint sets as trees, with and without the two speed-ups. */
const UnionFind = (VISUALIZATIONS.UnionFind = (() => ({
  colours: {
    active: "This move, and the roots it uses",
    done: "On the way to the root",
    ring: "Double circle: a root",
  },
  pseudocode: ({ tricks }) => [
    "find(x):",
    "  walk up from x to the root",
    ...(tricks ? ["  point everything on the way at the root"] : []),
    "union(x, y):",
    "  a = find(x); b = find(y)",
    "  if a = b: already together",
    ...(tricks
      ? [
          "  put the root of smaller rank under the other",
          "  if the ranks were equal: add 1 to the new root's rank",
        ]
      : ["  put b under a"]),
  ],
  fields: [
    {
      name: "ops",
      label: "Operations",
      type: "text",
      hint: "A-B joins two sets, and F finds the root of F.",
    },
    {
      name: "tricks",
      label: "Speed-ups",
      type: "select",
      options: [
        ["yes", "Union by rank and path compression"],
        ["no", "Neither"],
      ],
    },
  ],
  presets: [
    { label: "Join them up", raw: { ops: "A-B C-D A-C E-F G-H E-G A-E", tricks: "yes" } },
    { label: "Flatten a path", raw: { ops: "A-B C-D A-C D D", tricks: "yes" } },
    { label: "Already together", raw: { ops: "A-B B-C A-C", tricks: "yes" } },
    { label: "Without the speed-ups", raw: { ops: "B-A C-B D-C E-D F-E A", tricks: "no" } },
  ],
  parseInput(raw) {
    const p = String(raw.ops ?? "")
      .toUpperCase()
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);
    const odd = p.find((x) => !/^[A-Z](-[A-Z])?$/.test(x));
    if (odd) return { ok: false, error: `Cannot read "${odd.slice(0, 10)}". Use A-B to join, or A to find.` };
    if (!p.length) return { ok: false, error: "Enter at least one operation, such as A-B." };
    if (p.length > 200) return { ok: false, error: Parse.over(p.length, 200, "operations") };
    // Eight items to start with, and more as later letters are used or added.
    const last = Math.max(
      ...p
        .join("")
        .replace(/-/g, "")
        .split("")
        .map((c) => c.charCodeAt(0) - 64)
    );
    const count = Math.max(8, last, +raw.count || 0);
    return count > 26
      ? { ok: false, error: "All 26 letters are in use." }
      : { ok: true, input: { ops: p.map((x) => x.split("-")), tricks: raw.tricks !== "no", count } };
  },
  generateSteps({ ops, tricks, count = 8 }) {
    const all = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].slice(0, count);
    const parent = {};
    const rank = {};
    for (const x of all) (parent[x] = x), (rank[x] = 0);
    const LINE = tricks ? { roots: 5, same: 6, link: 7, tie: 8 } : { roots: 4, same: 5, link: 6 };
    let path = [];
    let roots = [];
    let op = null;
    const { steps, say } = Track(() => ({ parent, rank, path, roots, op, tricks }));
    say(
      `${
        count === 8 ? "Eight" : count
      } items, each alone in its own set. A set is a tree, and its root is the name of the set.`
    );
    const find = (x) => {
      const p = [x];
      while (parent[p.at(-1)] !== p.at(-1)) p.push(parent[p.at(-1)]);
      return p;
    };
    const flatten = (p) => {
      let k = 0;
      if (tricks) for (const x of p.slice(0, -2)) (parent[x] = p.at(-1)), k++;
      return k;
    };
    for (const o of ops) {
      roots = [];
      if (o.length === 1) {
        op = `find ${o[0]}`;
        path = find(o[0]);
        const r = path.at(-1);
        const n = path.length - 1;
        roots = [r];
        say(
          n
            ? `Find ${o[0]}: walk up ${n} step${n > 1 ? "s" : ""} to the root, ${r}.`
            : `Find ${o[0]}: it is a root itself.`,
          {},
          2
        );
        const k = flatten(path);
        if (k)
          say(
            `Now point ${Draw.and(path.slice(0, -2))} straight at ${r}. Next time ${
              k > 1 ? "they are" : "it is"
            } one step away.`,
            {},
            3
          );
        continue;
      }
      const [x, y] = o;
      const px = find(x);
      const py = find(y);
      const a = px.at(-1);
      const b = py.at(-1);
      op = `join ${x} and ${y}`;
      path = [...px, ...py];
      roots = [a, b];
      if (a === b) {
        flatten(px);
        flatten(py);
        say(
          `${x} and ${y} have the same root, ${a}. They are already together, so nothing is joined.`,
          {},
          LINE.same
        );
        continue;
      }
      const k = tricks ? Math.max(0, px.length - 2) + Math.max(0, py.length - 2) : 0;
      say(`Find both roots: ${x} is in ${a}'s tree, and ${y} is in ${b}'s tree.`, {}, LINE.roots);
      flatten(px);
      flatten(py);
      let up = a;
      let down = b;
      if (tricks && rank[a] < rank[b]) [up, down] = [b, a];
      const tie = tricks && rank[a] === rank[b];
      const before = [rank[a], rank[b]];
      parent[down] = up;
      if (tie) rank[up]++;
      roots = [up];
      path = [down, up];
      say(
        !tricks
          ? `Put ${b} under ${a}, without looking at which tree is taller.`
          : `${
              tie
                ? `Both ranks are ${before[0]}, so put ${down} under ${up}, whose rank becomes ${rank[up]}.`
                : `${down} has the smaller rank, so it goes under ${up}. The tree gets no taller.`
            }${k ? " The paths we walked are flat now, too." : ""}`,
        {},
        tie ? LINE.tie : LINE.link
      );
    }
    path = roots = [];
    op = null;
    const sets = all.filter((x) => parent[x] === x).length;
    const walks = all.map((x) => find(x));
    const longest = walks.reduce((a, b) => (b.length > a.length ? b : a));
    const far = longest.length - 1;
    const members = walks.filter((walk) => walk.at(-1) === longest.at(-1)).length;
    const isChain = far > 2 && far === members - 1;
    say(
      `${sets} set${sets > 1 ? "s" : ""} left. The longest walk to a root is ${far} step${
        far === 1 ? "" : "s"
      }.${isChain ? " That tree is a chain, as slow as a list." : ""}`
    );
    return steps;
  },
}))());
