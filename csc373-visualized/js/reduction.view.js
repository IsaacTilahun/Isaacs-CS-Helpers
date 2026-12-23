/* The formula, and one triangle per clause with edges between opposites. */
Reduction.view = (s) => {
  const U = 184, R = 23, W = Math.max(s.clauses.length * U + 10, 380), at = {};
  // Neighbouring triangles point different ways, so their edges do not run over each other.
  const SPOT = { 1: [[92, 130]], 2: [[92, 70], [92, 200]], 3: [[92, 60], [40, 200], [144, 200]] };
  for (const v of s.V) { const [x, y] = SPOT[s.clauses[v.i].length][v.j]; at[v.id] = { x: v.i * U + x, y: v.i % 2 ? 260 - y : y }; }
  const live = s.V.filter((v) => v.i < s.shown);
  let e = "", g = "";
  for (const a of live) for (const b of live) if (a.i === b.i && a.j < b.j) e += Draw.edge({ k: a.id + b.id, x1: at[a.id].x, y1: at[a.id].y, x2: at[b.id].x, y2: at[b.id].y, r1: R, r2: R });
  s.links.forEach(([a, b]) => {
    const p = at[a], q = at[b], far = Math.abs(p.x - q.x) > U * 1.4;
    e += Draw.edge({ k: "x" + a + b, x1: p.x, y1: p.y, x2: q.x, y2: q.y, r1: R, r2: R, bend: far ? (p.y + q.y < 260 ? -70 : 70) : 0, dash: true, tone: s.fresh === "links" ? "active" : s.failed ? "error" : "" });
  });
  for (const v of live) g += Draw.node({ k: v.id, ...at[v.id], r: R, t: v.l, tone: s.set.includes(v.id) ? "active" : "" });
  const good = (c) => s.truth && c.some((l) => s.truth[l.at(-1)] === (l.length === 1));
  const chips = s.clauses.map((c, i) => ({ k: "c" + i, t: c.join(" or "), tone: s.failed ? "error" : good(c) ? "done" : i === s.shown - 1 && !s.links.length && s.fresh === null && !s.set.length ? "active" : "" }));
  return Draw.panel("Every one of these must be true", Draw.chips(chips), { k: "formula", w: 2000 }) + Draw.pic(W, 270, e + g, "Graph built from the formula", 0.6);
};
