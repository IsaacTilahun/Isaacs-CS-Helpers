/* Disjoint sets as trees, with and without the two speed-ups. */
const UnionFind = (VISUALIZATIONS.UnionFind = (() => ({
  id: "union-find",
  pseudocode: ["find(x):", "  walk up from x to the root", "  point everything on the way at the root", "union(x, y):", "  a = find(x); b = find(y)", "  if a = b: already together", "  put the root of smaller rank under the other", "  if the ranks were equal: add 1 to the new root's rank"],
  fields: [
    { name: "ops", label: "Operations", type: "text", hint: "A-B joins two sets, and F finds the root of F. Letters A to H, up to 24." },
    { name: "tricks", label: "Speed-ups", type: "select", options: [["yes", "Union by rank and path compression"], ["no", "Neither"]] },
  ],
  presets: [
    { label: "Join them up", raw: { ops: "A-B C-D A-C E-F G-H E-G A-E", tricks: "yes" } },
    { label: "Flatten a path", raw: { ops: "A-B C-D A-C E-F G-H E-G A-E H D", tricks: "yes" } },
    { label: "Already together", raw: { ops: "A-B B-C A-C", tricks: "yes" } },
    { label: "Without the speed-ups", raw: { ops: "B-A C-B D-C E-D F-E A", tricks: "no" } },
  ],
  parseInput(raw) {
    const p = String(raw.ops ?? "").toUpperCase().trim().split(/[\s,]+/).filter(Boolean);
    const odd = p.find((x) => !/^[A-H](-[A-H])?$/.test(x));
    if (odd) return { ok: false, error: `Cannot read "${odd.slice(0, 10)}". Use A-B to join, or A to find.` };
    return p.length && p.length <= 24 ? { ok: true, input: { ops: p.map((x) => x.split("-")), tricks: raw.tricks !== "no" } } : { ok: false, error: "Use 1 to 24 operations. Press Undo or pick an example." };
  },
  generateSteps({ ops, tricks }) {
    const all = [..."ABCDEFGH"], parent = {}, rank = {};
    for (const x of all) (parent[x] = x), (rank[x] = 0);
    let path = [], roots = [], op = null;
    const { steps, say } = Track(() => ({ parent, rank, path, roots, op, tricks }));
    say("Eight items, each alone in its own set. A set is a tree, and its root is the name of the set.");
    const find = (x) => { const p = [x]; while (parent[p.at(-1)] !== p.at(-1)) p.push(parent[p.at(-1)]); return p; };
    const flatten = (p) => { let k = 0; if (tricks) for (const x of p.slice(0, -2)) (parent[x] = p.at(-1)), k++; return k; };
    for (const o of ops) {
      roots = [];
      if (o.length === 1) {
        op = `find ${o[0]}`;
        path = find(o[0]);
        const r = path.at(-1), n = path.length - 1;
        roots = [r];
        say(n ? `Find ${o[0]}: walk up ${n} step${n > 1 ? "s" : ""} to the root, ${r}.` : `Find ${o[0]}: it is a root itself.`, {}, 2);
        const k = flatten(path);
        if (k) say(`Now point ${path.slice(0, -2).join(" and ")} straight at ${r}. Next time ${k > 1 ? "they are" : "it is"} one step away.`, {}, 3);
        continue;
      }
      const [x, y] = o, px = find(x), py = find(y), a = px.at(-1), b = py.at(-1);
      op = `join ${x} and ${y}`;
      path = [...px, ...py];
      roots = [a, b];
      if (a === b) { flatten(px); flatten(py); say(`${x} and ${y} have the same root, ${a}. They are already together, so nothing is joined.`, {}, 6); continue; }
      const k = tricks ? Math.max(0, px.length - 2) + Math.max(0, py.length - 2) : 0;
      say(`Find both roots: ${x} is in ${a}'s tree, and ${y} is in ${b}'s tree.`, {}, 5);
      flatten(px);
      flatten(py);
      let up = a, down = b;
      if (tricks && rank[a] < rank[b]) [up, down] = [b, a];
      const tie = tricks && rank[a] === rank[b];
      const before = [rank[a], rank[b]];
      parent[down] = up;
      if (tie) rank[up]++;
      roots = [up];
      path = [down, up];
      say(!tricks ? `Put ${b} under ${a}, without looking at which tree is taller.` : `${tie ? `Both ranks are ${before[0]}, so put ${down} under ${up}, whose rank becomes ${rank[up]}.` : `${down} has the smaller rank, so it goes under ${up}. The tree gets no taller.`}${k ? " The paths we walked are flat now, too." : ""}`, {}, tie ? 8 : 7);
    }
    path = roots = [];
    op = null;
    const sets = all.filter((x) => parent[x] === x).length, tall = Math.max(...all.map((x) => find(x).length - 1));
    say(`${sets} set${sets > 1 ? "s" : ""} left. The longest walk to a root is ${tall} step${tall === 1 ? "" : "s"}.${tricks ? "" : " The tree is a chain, as slow as a list."}`.replace(tall < 3 ? " The tree is a chain, as slow as a list." : "\u0000", ""));
    return steps;
  },
}))());
