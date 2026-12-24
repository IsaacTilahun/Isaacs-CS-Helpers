/* A row of trees that join into one. */
Huffman.view = (s) => {
  const N = s.nodes;
  const kids = (x) => (x === -1 ? s.forest : N[x].kids);
  const { pos, width, depth } = Draw.layoutTree(-1, kids);
  const U = 61;
  const R = 22;
  const W = Math.max(width, 6) * U;
  const leaves = N.filter((q) => q.c);
  const at = (x) => ({ x: (pos.get(x).x + 0.5) * U, y: 28 + (pos.get(x).depth - 1) * 68 });
  let e = "";
  let g = "";
  for (const q of N) {
    const p = at(q.id);
    q.kids.forEach((k, i) => {
      const c = at(k);
      e += Draw.edge({
        k: "e" + k,
        x1: p.x,
        y1: p.y,
        x2: c.x,
        y2: c.y,
        r1: R,
        r2: q.kids && N[k].c ? 20 : R,
        t: i,
        tone: s.pick.includes(q.id) ? "active" : "",
      });
    });
    const tone = Draw.tone({ active: s.pick.includes(q.id), done: s.codes });
    g += q.c
      ? Draw.cell({ k: "n" + q.id, x: p.x - 24, y: p.y - 21, w: 48, h: 42, t: [q.c, q.n], tone })
      : Draw.node({ k: "n" + q.id, ...p, r: R, t: q.n, tone });
  }
  const table = s.codes
    ? Draw.panel(
        "Codes",
        Draw.table({
          cols: ["letter", "times", "code"],
          rows: s.codes.map((c) => ({ k: c.c, cells: [c.c, c.n, c.code] })),
        }),
        { k: "codes" }
      )
    : "";
  return Draw.pic(W, 58 + Math.max(depth - 1, 2) * 68, e + g, `Trees for ${leaves.length} letters`) + table;
};
