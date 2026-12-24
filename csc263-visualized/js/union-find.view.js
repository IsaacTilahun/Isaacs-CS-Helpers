/* One tree per set, drawn side by side, roots at the top. */
UnionFind.view = (s) => {
  const all = Object.keys(s.parent);
  const kids = (x) =>
    x === "*" ? all.filter((c) => s.parent[c] === c) : all.filter((c) => c !== x && s.parent[c] === x);
  const { pos, width, depth } = Draw.layoutTree("*", kids);
  const U = 70;
  const R = 22;
  const W = Math.max(8, width) * U;
  const at = (x) => ({ x: (pos.get(x).x + 0.5) * U, y: 44 + (pos.get(x).depth - 1) * 72 });
  let e = "";
  let g = "";
  for (const x of all) {
    const p = at(x);
    const root = s.parent[x] === x;
    if (!root) {
      const q = at(s.parent[x]);
      e += Draw.edge({
        k: "e" + x,
        x1: p.x,
        y1: p.y,
        x2: q.x,
        y2: q.y,
        r1: R,
        r2: R + 2,
        arrow: true,
        tone: s.path.includes(x) && s.path.includes(s.parent[x]) ? "active" : "",
      });
    }
    g += Draw.node({
      k: x,
      ...p,
      r: R,
      t: x,
      ring: root,
      tone: Draw.tone({ active: s.roots.includes(x), done: s.path.includes(x) }),
      note: root && s.tricks ? `rank ${s.rank[x]}` : "",
      noteAt: "top",
    });
  }
  return (
    Draw.panel("", Draw.chips(s.op ? [{ k: "op", t: s.op, tone: "active" }] : [], "nothing running"), {
      k: "op",
      w: 2000,
    }) + Draw.pic(W, 74 + Math.max(depth - 1, 2) * 72, e + g, "Sets as trees")
  );
};
