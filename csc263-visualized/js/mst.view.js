/* The graph, and the edges sorted by weight. */
Mst.view = (s) => {
  // Two rows of vertices, except for the first and last, which sit at the ends.
  const n = s.vertices.length, R = 23, cols = Math.ceil((n - 2) / 2) + 2, U = 128, W = (cols - 1) * U + 80, at = {};
  s.vertices.forEach((v, i) => { const c = i === 0 ? 0 : Math.ceil(i / 2), end = i === 0 || (i === n - 1 && n % 2 === 0); at[v] = { x: 40 + c * U + (end ? 0 : i % 2 ? 0 : 0), y: end ? 135 : i % 2 ? 36 : 234 }; });
  let e = "", g = "";
  for (const x of s.order) {
    const a = at[x.u], b = at[x.v];
    const tone = x.id === s.look ? (x.s === "out" ? "error" : "active") : x.s === "in" ? "done" : x.s === "out" ? "mute" : s.crossing.includes(x.id) ? "active" : "";
    e += Draw.edge({ k: x.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, r1: R, r2: R, t: x.w, tone, cls: x.s === "in" ? "thick" : "", dash: s.crossing.includes(x.id), tAt: 0.42 });
  }
  for (const v of s.vertices) g += Draw.node({ k: v, ...at[v], r: R, t: v, tone: s.tree.includes(v) ? "done" : "" });
  const rows = s.order.map((x) => ({ k: x.id, tone: x.id === s.look ? (x.s === "out" ? "error" : "active") : x.s === "in" ? "done" : x.s === "out" ? "mute" : "", cells: [`${x.u}-${x.v}`, x.w, x.s === "in" ? "taken" : x.s === "out" ? "skipped" : ""] }));
  return Draw.pic(W, 270, e + g, "Weighted graph", 0.7) + Draw.panel("Edges, cheapest first", Draw.table({ cols: ["edge", "cost", ""], rows }), { k: "edges" }) + Draw.panel("", Draw.facts([["Total cost", s.total]]), { k: "total" });
};
