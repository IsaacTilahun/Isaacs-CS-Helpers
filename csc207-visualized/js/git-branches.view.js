/* Commits left to right, one lane per branch, names hanging off commits. */
GitBranches.view = (s) => {
  const U = Math.min(96, 760 / Math.max(s.commits.length, 6)), R = 23, L = 104, X = 40;
  const at = {};
  s.commits.forEach((c, i) => (at[c.id] = { x: X + i * U, y: 34 + c.lane * L }));
  let e = "", g = "";
  for (const c of s.commits) for (const p of c.parents) e += Draw.edge({ k: c.id + p, x1: at[c.id].x, y1: at[c.id].y, x2: at[p].x, y2: at[p].y, r1: R, r2: R + 2, arrow: true, tone: c.id === s.hot ? "active" : "" });
  for (const c of s.commits) g += Draw.node({ k: c.id, ...at[c.id], r: R, t: c.id, tone: c.id === s.hot ? "active" : c.id === s.base ? "done" : "" });
  const here = {};
  for (const [name, id] of Object.entries(s.branches)) {
    const n = (here[id] = (here[id] ?? -1) + 1), on = name === s.head;
    g += Draw.cell({ k: "b-" + name, x: at[id].x - 40, y: at[id].y + R + 8 + n * 29, w: 80, h: 26, t: name, cls: "round", tone: on ? (s.clash ? "error" : "active") : "done" });
  }
  const W = Math.max(480, X + s.commits.length * U), H = 34 + (s.lanes.length - 1) * L + 90 + (s.lanes.length > 2 ? 30 : 0);
  return (
    Draw.panel("", Draw.chips(s.cmd ? [{ k: "cmd", t: s.cmd, tone: s.clash ? "error" : "active" }] : [], "arrows point to parents, and HEAD is on the solid name"), { k: "cmd", w: 2000 }) + Draw.pic(W, H, e + g, "Commit graph")
  );
};
