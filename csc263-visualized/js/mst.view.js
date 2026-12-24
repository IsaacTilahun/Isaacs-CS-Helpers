/* The graph, and the edges sorted by weight. */
Mst.view = (() => {
  const RADIUS = 23;

  // edge.s is "in" once it is taken and "out" once it is skipped.
  const toneOf = (s, edge) => {
    if (edge.id === s.look) return edge.s === "out" ? "error" : "active";
    return { in: "done", out: "mute" }[edge.s] || "";
  };

  return (s) => {
    const { at, width, height } = WeightedGraph.layout(s.vertices);
    const edges = s.order.map((edge) => {
      const from = at[edge.u];
      const to = at[edge.v];
      const isCrossing = s.crossing.includes(edge.id);
      return Draw.edge({
        k: edge.id,
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        r1: RADIUS,
        r2: RADIUS,
        t: edge.w,
        tAt: 0.42,
        tone: toneOf(s, edge) || (isCrossing ? "active" : ""),
        cls: edge.s === "in" ? "thick" : "",
        dash: isCrossing,
      });
    });
    const vertices = s.vertices.map((v) =>
      Draw.node({ k: v, ...at[v], r: RADIUS, t: v, tone: s.tree.includes(v) ? "done" : "" })
    );
    const rows = s.order.map((edge) => ({
      k: edge.id,
      tone: toneOf(s, edge),
      cells: [`${edge.u}-${edge.v}`, edge.w, { in: "taken", out: "skipped" }[edge.s] || ""],
    }));
    return (
      Draw.pic(width, height, edges.join("") + vertices.join(""), "Weighted graph", 0.7) +
      Draw.panel("Edges, cheapest first", Draw.table({ cols: ["edge", "cost", ""], rows }), { k: "edges" }) +
      Draw.panel("", Draw.facts([["Total cost", s.total]]), { k: "total" })
    );
  };
})();
