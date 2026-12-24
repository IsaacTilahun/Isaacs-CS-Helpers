/* The network with its flow, and the residual graph, drawn side by side. */
MaxFlow.view = (s) => {
  const spots = Object.values(s.plan.pos);
  const R = 17;
  const W = Math.max(350, 48 + 76 * (s.plan.cols - 1));
  const H = Math.max(280, 80 + 48 * (Math.max(...spots.map((p) => p.of)) - 1));
  const at = {};
  for (const v of s.vertices) {
    const p = s.plan.pos[v];
    at[v] = {
      x: 24 + (p.col * (W - 48)) / Math.max(1, s.plan.cols - 1),
      y: p.of === 1 ? H / 2 : 40 + (p.row * (H - 80)) / (p.of - 1),
    };
  }
  // Vertices alone in neighbouring columns would hide edges that skip past them.
  const blocked = (u, v) =>
    s.vertices.some((w) => {
      if (w === u || w === v) return false;
      const a = at[u];
      const b = at[v];
      const c = at[w];
      const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      const q = ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / len2;
      return q > 0 && q < 1 && Math.hypot(a.x + q * (b.x - a.x) - c.x, a.y + q * (b.y - a.y) - c.y) < R + 8;
    });
  const inS = (v) => s.reached && s.reached.includes(v);
  const nodes = (k) =>
    s.vertices
      .map((v) => {
        const onPath = s.path && (v === "s" || s.path.some((r) => r.v === v));
        return Draw.node({
          k: k + v,
          ...at[v],
          r: R,
          t: v,
          tone: Draw.tone({ active: onPath, done: inS(v) }),
        });
      })
      .join("");

  const flows = s.edges
    .map((e, i) => {
      const hit = s.path && s.path.find((r) => r.edge === i);
      const cut = s.cut && s.cut.includes(i);
      return Draw.edge({
        k: "f" + i,
        x1: at[e.u].x,
        y1: at[e.u].y,
        x2: at[e.v].x,
        y2: at[e.v].y,
        r1: R,
        r2: R + 2,
        arrow: true,
        bend: blocked(e.u, e.v) ? 50 : 0,
        tAt: 0.45,
        t: `${s.flow[i]}/${e.cap}`,
        tone: Draw.tone({ error: cut, active: hit, done: s.flow[i] && !s.cut }),
      });
    })
    .join("");
  const residual = s.residual
    .map((r) => {
      const hit =
        s.phase !== "augment" && s.path && s.path.some((p) => p.edge === r.edge && p.back === r.back);
      const both = s.flow[r.edge] > 0 && s.flow[r.edge] < s.edges[r.edge].cap;
      const e = s.edges[r.edge];
      const base = blocked(e.u, e.v) ? 50 : 0;
      const bend = (r.back ? -base : base) + (both ? 13 : 0);
      return Draw.edge({
        k: `r${r.edge}${r.back ? "b" : "f"}`,
        x1: at[r.u].x,
        y1: at[r.u].y,
        x2: at[r.v].x,
        y2: at[r.v].y,
        r1: R,
        r2: R + 2,
        arrow: true,
        bend,
        tAt: both ? 0.36 : 0.45,
        t: r.room,
        dash: r.back,
        tone: hit ? "active" : "",
      });
    })
    .join("");

  return (
    Draw.panel(
      "Network",
      Draw.svg(W, H, flows + nodes("a"), { label: `Network carrying ${s.value} units` }),
      { w: W, note: "flow / capacity" }
    ) +
    Draw.panel("Residual graph", Draw.svg(W, H, residual + nodes("b"), { label: "Residual graph" }), {
      w: W,
      note: "dashed edges can take flow back",
    }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Flow from s to t", { t: s.value, tone: s.phase === "augment" ? "active" : "" }],
        ["Bottleneck", s.bottleneck ?? "\u2013"],
        ...(s.cut
          ? [["Capacity of the cut", { t: s.cut.reduce((t, i) => t + s.edges[i].cap, 0), tone: "error" }]]
          : []),
      ]),
      { k: "facts", w: 2000 }
    )
  );
};
