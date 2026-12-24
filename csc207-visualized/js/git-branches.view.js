/* Commits left to right, one lane per branch, names hanging off commits. */
GitBranches.view = (s) => {
  const w = Math.max(80, s.long * 8.4 + 14);
  const U = w + 16;
  const R = 23;
  const L = Math.max(104, 46 + s.pile * 29);
  const X = w / 2 + 2;
  const at = {};
  s.commits.forEach((c, i) => (at[c.id] = { x: X + i * U, y: 34 + c.lane * L }));
  let e = "";
  let g = "";
  for (const c of s.commits)
    for (const p of c.parents)
      e += Draw.edge({
        k: c.id + p,
        x1: at[c.id].x,
        y1: at[c.id].y,
        x2: at[p].x,
        y2: at[p].y,
        r1: R,
        r2: R + 2,
        arrow: true,
        tone: c.id === s.hot ? "active" : "",
      });
  for (const c of s.commits)
    g += Draw.node({
      k: c.id,
      ...at[c.id],
      r: R,
      t: c.id,
      tone: Draw.tone({ active: c.id === s.hot, done: c.id === s.base }),
    });
  const here = {};
  for (const [name, id] of Object.entries(s.branches)) {
    const n = (here[id] = (here[id] ?? -1) + 1);
    const on = name === s.head;
    g += Draw.cell({
      k: "b-" + name,
      x: at[id].x - w / 2,
      y: at[id].y + R + 8 + n * 29,
      w,
      h: 26,
      t: name,
      cls: "round",
      tone: on ? (s.clash ? "error" : "active") : "done",
    });
  }
  const W = Math.max(480, s.commits.length * U + 4);
  const H = 34 + (s.lanes.length - 1) * L + Math.max(90, 34 + s.pile * 29);
  return (
    Draw.panel(
      "",
      Draw.chips(
        s.cmd ? [{ k: "cmd", t: s.cmd, tone: s.clash ? "error" : "active" }] : [],
        "arrows point to parents, and HEAD is on the solid name"
      ),
      { k: "cmd", w: 2000 }
    ) + Draw.pic(W, H, e + g, "Commit graph")
  );
};
