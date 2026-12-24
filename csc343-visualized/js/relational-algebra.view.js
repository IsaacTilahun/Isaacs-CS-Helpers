/* The query tree, and the tables going in and coming out of the current node. */
RelationalAlgebra.view = (s) => {
  const { pos, width, depth } = Draw.layoutTree(s.nodes[0], (nd) => nd.kids.map((i) => s.nodes[i]));
  const W = Math.max(380, width * 138);
  const GX = W / width;
  const GY = 100;
  const w = 128;
  const at = (nd) => ({ x: GX * (pos.get(nd).x + 0.5), y: 30 + pos.get(nd).depth * GY });
  const linesOf = (nd) =>
    nd.note ? [nd.t, ...(nd.op === "select" ? nd.note.split(", ") : [nd.note])] : nd.t;
  const heightOf = (nd) => (nd.note ? 16 + linesOf(nd).length * 17 : 38);
  let e = "";
  let g = "";
  for (const nd of s.nodes) {
    const p = at(nd);
    const tone = Draw.tone({ active: nd.id === s.now, done: nd.rows !== null });
    for (const k of nd.kids) {
      const q = at(s.nodes[k]);
      e += Draw.edge({
        k: "e" + k,
        x1: q.x,
        y1: q.y - 26,
        x2: p.x,
        y2: p.y - 22 + heightOf(nd),
        arrow: true,
        tone: nd.id === s.now ? "active" : "",
      });
    }
    g += Draw.cell({
      k: "n" + nd.id,
      x: p.x - w / 2,
      y: p.y - 24,
      w,
      h: heightOf(nd),
      t: linesOf(nd),
      cls: "round",
      tone,
    });
  }
  const table = (t, k, title, marks) =>
    Draw.panel(
      title,
      Draw.table({
        cols: t.cols,
        rows: t.rows.map((r, i) => ({
          k: r.join("|"),
          tone: marks && marks.length ? (marks[i] ? "active" : "mute") : "",
          cells: r,
        })),
        empty: "no rows",
      }),
      { k }
    );
  const ins = s.inputs
    .map((t, i) =>
      table(t, "in" + i, s.inputs.length > 1 ? (i ? "Right" : "Left") : "In", i === 0 ? s.marks : null)
    )
    .join("");
  return (
    Draw.panel("", Draw.svg(W, 80 + depth * GY + 14, e + g, { label: "Query tree" }), { k: "tree", w: W }) +
    `<div class="side" data-k="side"><div class="row" data-k="ins">${ins}</div>${
      s.result ? table(s.result, "out", s.now === null ? "Answer" : s.inputs.length ? "Out" : "Table") : ""
    }</div>`
  );
};
