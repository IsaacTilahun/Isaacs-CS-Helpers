/* The graph, and the edges sorted by weight. */
Mst.view = (() => {
  const RADIUS = 23;

  /** Two rows of vertices, except for the first and last, which sit at the ends. */
  const inRows = (vertices) => {
    const COLUMN = 128;
    const count = vertices.length;
    const columns = Math.ceil((count - 2) / 2) + 2;
    const at = {};
    vertices.forEach((v, i) => {
      const isEnd = i === 0 || (i === count - 1 && count % 2 === 0);
      at[v] = { x: 40 + Math.ceil(i / 2) * COLUMN, y: isEnd ? 135 : i % 2 ? 36 : 234 };
    });
    return { at, width: (columns - 1) * COLUMN + 80, height: 270 };
  };

  /** Around an oval, so that no edge has to cross a vertex. */
  const inOval = (vertices) => {
    const count = vertices.length;
    const rx = Math.max(230, count * 21);
    const ry = Math.max(165, count * 14);
    const at = {};
    vertices.forEach((v, i) => {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      at[v] = { x: rx + 30 + Math.cos(angle) * rx, y: ry + 30 + Math.sin(angle) * ry };
    });
    return { at, width: 2 * rx + 60, height: 2 * ry + 60 };
  };

  // edge.s is "in" once it is taken and "out" once it is skipped.
  const toneOf = (s, edge) => {
    if (edge.id === s.look) return edge.s === "out" ? "error" : "active";
    return { in: "done", out: "mute" }[edge.s] || "";
  };

  return (s) => {
    const { at, width, height } = s.vertices.length <= 8 ? inRows(s.vertices) : inOval(s.vertices);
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
