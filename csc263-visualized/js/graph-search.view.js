/* The graph on an oval, the queue or stack, and a table of results. */
GraphSearch.view = (s) => {
  const W = 420, H = 330, R = 21;
  const bfs = s.method === "bfs";
  const at = {};
  s.vertices.forEach((v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / s.vertices.length;
    at[v] = { x: W / 2 + Math.cos(a) * (W / 2 - 40), y: H / 2 + Math.sin(a) * (H / 2 - 30) };
  });
  const tree = (u, v) => s.info[v].parent === u || s.info[u].parent === v;
  let g = "";
  for (const [u, v] of s.edges) {
    const looking = s.look && s.current && [u, v].includes(s.look) && [u, v].includes(s.current);
    g += Draw.edge({ k: u + v, x1: at[u].x, y1: at[u].y, x2: at[v].x, y2: at[v].y, r1: R, r2: R, tone: looking ? "active" : tree(u, v) ? "done" : "" });
  }
  for (const v of s.vertices) {
    const { status } = s.info[v];
    g += Draw.node({ k: v, ...at[v], r: R, t: v, ring: status === "waiting", tone: v === s.current ? "active" : status === "finished" ? "done" : "" });
  }

  const inf = "\u221e";
  const rows = s.vertices.map((v) => {
    const i = s.info[v];
    return { k: v, tone: v === s.current ? "active" : i.status === "finished" ? "done" : "", cells: bfs ? [v, i.dist ?? inf, i.parent ?? ""] : [v, i.d ?? "", i.f ?? "", i.parent ?? ""] };
  });
  return (
    Draw.panel("Graph", Draw.svg(W, H, g, { label: "Graph being searched" }), { w: W, note: `double ring: in the ${bfs ? "queue" : "stack"}` }) +
    `<div class="side" data-k="side">` +
    Draw.panel(bfs ? "Queue" : "Stack", Draw.chips(s.line.map((v) => ({ k: v, t: v, tone: !bfs && v === s.current ? "active" : "" }))), { k: "line", note: bfs ? "front first" : "top is last" }) +
    Draw.panel(bfs ? "Distances" : "Times", Draw.table({ cols: bfs ? ["Vertex", "Distance", "Found from"] : ["Vertex", "Discovered", "Finished", "Found from"], rows }), { k: "results" }) +
    `</div>`
  );
};
