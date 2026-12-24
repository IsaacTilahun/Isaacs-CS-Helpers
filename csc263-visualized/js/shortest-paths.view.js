/* The road map, with the best distance found so far next to each vertex. */
ShortestPaths.view = (() => {
  const RADIUS = 23;
  const show = (distance) => distance ?? "\u221e";

  return (s) => {
    const { at, width, height } = WeightedGraph.layout(s.vertices);
    const isRoute = ({ u, v }) => s.from[v] === u || s.from[u] === v;
    const toneOf = (vertex) =>
      Draw.tone({ active: vertex === s.now || vertex === s.look?.to, done: s.final.includes(vertex) });

    const edges = s.edges.map((edge) => {
      const isTried = edge.id === s.look?.id;
      return Draw.edge({
        k: edge.id,
        x1: at[edge.u].x,
        y1: at[edge.u].y,
        x2: at[edge.v].x,
        y2: at[edge.v].y,
        r1: RADIUS,
        r2: RADIUS,
        t: edge.w,
        tAt: 0.42,
        tone: isTried ? (s.look.isShorter ? "active" : "error") : isRoute(edge) ? "done" : "",
        cls: isRoute(edge) ? "thick" : "",
      });
    });
    const vertices = s.vertices.map((v) =>
      Draw.node({
        k: v,
        ...at[v],
        r: RADIUS,
        t: v,
        note: show(s.distance[v]),
        noteAt: "top",
        tone: toneOf(v),
      })
    );
    const rows = s.vertices.map((v) => ({
      k: v,
      tone: toneOf(v),
      cells: [v, show(s.distance[v]), s.from[v] ?? "", s.final.includes(v) ? "final" : ""],
    }));
    return (
      Draw.pic(width, height, edges.join("") + vertices.join(""), "Map with distances", 0.7) +
      Draw.panel(
        `Shortest known distance from ${s.start}`,
        Draw.table({ cols: ["to", "distance", "last stop", ""], rows }),
        { k: "distances" }
      )
    );
  };
})();
