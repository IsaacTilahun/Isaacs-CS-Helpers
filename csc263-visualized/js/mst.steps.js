/* Kruskal and Prim on the same weighted graph. */
const Mst = (VISUALIZATIONS.Mst = (() => {
  const G = "A-B 4, A-C 7, B-C 2, B-D 5, C-E 8, D-E 3, D-F 9, E-F 6";
  return {
    colours: { active: "Being considered", done: "In the tree", error: "Would close a loop" },
    pseudocode: ({ algo }) =>
      algo === "kruskal"
        ? [
            "sort the edges by weight",
            "for each edge, cheapest first:",
            "  if its ends are not connected yet: take it",
            "  otherwise: skip it",
          ]
        : [
            "tree = {first vertex}",
            "while some vertex is outside the tree:",
            "  take the cheapest edge that leaves the tree",
            "  add the vertex at its other end",
          ],
    fields: [
      { name: "edges", label: "Edges", type: "lines", rows: 3, hint: "Like A-B 4, separated by commas." },
      {
        name: "algo",
        label: "Algorithm",
        type: "select",
        options: [
          ["kruskal", "Kruskal"],
          ["prim", "Prim"],
        ],
      },
    ],
    presets: [
      { label: "Kruskal", raw: { edges: G, algo: "kruskal" } },
      { label: "Prim, same graph", raw: { edges: G, algo: "prim" } },
      { label: "Equal weights", raw: { edges: "A-B 1, B-C 1, C-D 1, A-D 1, A-C 1", algo: "kruskal" } },
    ],
    parseInput(raw) {
      const parts = String(raw.edges ?? "")
        .toUpperCase()
        .split(/[,\n]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      const edges = [];
      const seen = new Set();
      const vs = new Set();
      for (const p of parts) {
        const m = p.match(/^([A-Z])\s*-\s*([A-Z])\s+(\d{1,3})$/);
        if (!m)
          return {
            ok: false,
            error: `Cannot read "${p.slice(0, 16)}". Write edges like A-B 4, with commas between them.`,
          };
        const [u, v] = [m[1], m[2]].sort();
        if (u === v) return { ok: false, error: `${u}-${v} joins ${u} to itself. Remove it.` };
        if (seen.has(u + v)) return { ok: false, error: `The edge ${u}-${v} is listed twice.` };
        seen.add(u + v);
        vs.add(u).add(v);
        edges.push([u, v, +m[3]]);
      }
      if (!edges.length) return { ok: false, error: "Enter at least one edge, such as A-B 4." };
      if (edges.length > 150) return { ok: false, error: Parse.over(edges.length, 150, "edges") };
      const reach = new Set([edges[0][0]]);
      for (let i = 0; i < vs.size; i++)
        for (const [u, v] of edges) if (reach.has(u) || reach.has(v)) reach.add(u).add(v);
      if (reach.size < vs.size)
        return {
          ok: false,
          error: `The graph is in separate pieces: ${Draw.some(
            [...vs].filter((v) => !reach.has(v)).sort()
          )} cannot be reached from ${edges[0][0]}.`,
        };
      return { ok: true, input: { edges, vertices: [...vs].sort(), algo: raw.algo } };
    },
    generateSteps({ edges, vertices, algo }) {
      const order = edges
        .map(([u, v, w]) => ({ id: u + v, u, v, w, s: "" }))
        .sort((a, b) => a.w - b.w || (a.id < b.id ? -1 : 1));
      let look = null;
      let tree = [];
      let total = 0;
      let crossing = [];
      const { steps, say } = Track(() => ({ vertices, order, look, tree, total, algo, crossing }));
      const kept = () => order.filter((e) => e.s === "in").length;
      if (algo === "kruskal") {
        const group = Object.fromEntries(vertices.map((v) => [v, v]));
        say("List the edges from cheapest to most expensive, then go down the list.", {}, 1);
        for (const e of order) {
          if (kept() === vertices.length - 1) break;
          look = e.id;
          const [a, b] = [group[e.u], group[e.v]];
          tree = [];
          if (a === b) {
            e.s = "out";
            say(
              `${e.u}-${e.v} costs ${e.w}, but ${e.u} and ${e.v} are already connected. Taking it would close a cycle, so skip it.`,
              {},
              4
            );
          } else {
            for (const v of vertices) if (group[v] === b) group[v] = a;
            e.s = "in";
            total += e.w;
            tree = vertices.filter((v) => group[v] === a);
            say(`${e.u}-${e.v} costs ${e.w} and connects two separate pieces. Take it.`, {}, 3);
          }
        }
      } else {
        tree = [vertices[0]];
        say(`Start from ${vertices[0]}. The tree is just this one vertex.`, {}, 1);
        while (tree.length < vertices.length) {
          look = null;
          const cross = order.filter((e) => tree.includes(e.u) !== tree.includes(e.v));
          crossing = cross.map((e) => e.id);
          const e = cross[0];
          say(
            `${
              cross.length > 1 ? `${cross.length} edges leave` : "One edge leaves"
            } the tree. The cheapest is ${e.u}-${e.v}, which costs ${e.w}.`,
            {},
            3
          );
          const v = tree.includes(e.u) ? e.v : e.u;
          e.s = "in";
          total += e.w;
          tree.push(v);
          look = e.id;
          crossing = [];
          say(`Take it. ${v} joins the tree.`, {}, 4);
        }
      }
      look = null;
      crossing = [];
      tree = vertices;
      say(
        `Everything is connected with ${vertices.length - 1} edge${
          vertices.length > 2 ? "s" : ""
        }, for a total of ${total}. No other choice of edges is cheaper.`
      );
      return steps;
    },
  };
})());
