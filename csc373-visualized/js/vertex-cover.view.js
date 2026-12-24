/* The graph, with the chosen edges thick and the best cover beside it at the end. */
VertexCover.view = (s) => {
  const n = s.vertices.length;
  const R = 22;
  const at = {};
  const rx = Math.max(160, n * 9.5);
  const ry = Math.max(118, n * 8.5);
  const W = 2 * rx + 80;
  const H = 2 * ry + 64;
  // A vertex joined to all the others goes in the middle.
  const hub = n > 3 ? s.vertices.find((v) => s.edges.every((e) => e.includes(v))) : undefined;
  const ring = s.vertices.filter((v) => v !== hub);
  ring.forEach((v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / ring.length;
    at[v] = { x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry };
  });
  if (hub) at[hub] = { x: W / 2, y: H / 2 };
  const graph = (cover, k, mine) => {
    let e = "";
    let g = "";
    for (const [u, v] of s.edges) {
      const id = u + v;
      const pick = mine && s.chosen.includes(id);
      e += Draw.edge({
        k: k + id,
        x1: at[u].x,
        y1: at[u].y,
        x2: at[v].x,
        y2: at[v].y,
        r1: R,
        r2: R,
        cls: pick ? "thick" : "",
        tone:
          mine && s.look === id ? "active" : Draw.tone({ active: pick, done: mine && s.seen.includes(id) }),
      });
    }
    for (const v of s.vertices)
      g += Draw.node({ k: k + v, ...at[v], r: R, t: v, tone: cover.includes(v) ? "active" : "" });
    return Draw.svg(W, H, e + g, {
      label: mine ? "Graph with the cover so far" : "Graph with the smallest cover",
      min: 0.78,
    });
  };
  return (
    Draw.panel(s.best ? "Our cover" : "Cover so far", graph(s.cover, "a", true), {
      k: "ours",
      w: W,
      note: `${s.cover.length} vertices`,
    }) +
    (s.best
      ? Draw.panel("Fewest possible", graph(s.best, "b", false), {
          k: "best",
          w: W,
          note: `${s.best.length} ${s.best.length === 1 ? "vertex" : "vertices"}`,
        })
      : "")
  );
};
