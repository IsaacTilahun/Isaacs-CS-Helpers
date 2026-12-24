/* The points cut into boxes, and the tree of questions beside them. */
DecisionTree.view = (s) => {
  const S = 350;
  const P = 28;
  const U = (S - P - 8) / 10;
  const X = (v) => P + v * U;
  const Y = (v) => S - P - v * U;
  const n = (v) => Math.round(v * 10) / 10;
  const N = (id) => s.nodes[id];
  let g = "";
  for (const q of s.nodes) {
    if (q.kids.length) continue;
    const [x0, y0, x1, y1] = q.box;
    const fill = q.id === s.now ? "none" : q.leaf === 1 ? "var(--done)" : "none";
    g += `<rect data-k="b${q.id}" x="${n(X(x0))}" y="${n(Y(y1))}" width="${n((x1 - x0) * U)}" height="${n(
      (y1 - y0) * U
    )}" fill="${fill}" stroke="var(--ink-2)" stroke-width="1.5"/>`;
  }
  s.points.forEach(
    ([x, y, c], i) =>
      (g += c
        ? `<rect data-k="p${i}" x="${n(X(x) - 6)}" y="${n(
            Y(y) - 6
          )}" width="12" height="12" fill="var(--ink)"/>`
        : `<circle data-k="p${i}" cx="${n(X(x))}" cy="${n(
            Y(y)
          )}" r="6.5" fill="var(--page)" stroke="var(--ink)" stroke-width="2"/>`)
  );
  if (s.now !== null) {
    const [x0, y0, x1, y1] = N(s.now).box;
    const cut = (t, k, tone) =>
      Draw.wire({
        k,
        pts: t.axis
          ? [
              [X(x0), Y(t.at)],
              [X(x1), Y(t.at)],
            ]
          : [
              [X(t.at), Y(y0)],
              [X(t.at), Y(y1)],
            ],
        tone,
        dash: tone !== "active",
        cls: "thick",
      });
    g += `<rect data-k="now" x="${n(X(x0))}" y="${n(Y(y1))}" width="${n((x1 - x0) * U)}" height="${n(
      (y1 - y0) * U
    )}" fill="none" stroke="var(--strong)" stroke-width="3"/>`;
    s.tries.forEach((t, i) => (g += cut(t, "try" + i, "")));
    if (N(s.now).cut) g += cut(N(s.now).cut, "cut", "active");
  }
  for (const v of [0, 5, 10])
    g +=
      Draw.text({ x: X(v), y: S - 14, t: v, anchor: "middle", cls: "small dim" }) +
      Draw.text({ x: P - 6, y: Y(v), t: v, anchor: "end", cls: "small dim" });
  g +=
    Draw.text({ x: X(7.5), y: S - 12, t: "across", anchor: "middle", cls: "dim" }) +
    Draw.text({ x: P - 6, y: Y(7.5), t: "up", anchor: "end", cls: "dim" });
  const { pos, width, depth } = Draw.layoutTree(s.nodes[0], (q) => q.kids.map(N));
  const w = 114;
  const G = 122;
  const at = (q) => ({ x: (pos.get(q).x + 0.5) * G, y: 6 + pos.get(q).depth * 98 });
  let t = "";
  let e = "";
  for (const q of s.nodes) {
    const p = at(q);
    q.kids.forEach((id, i) => {
      const c = at(N(id));
      e += Draw.edge({ k: "e" + id, x1: p.x, y1: p.y + 66, x2: c.x, y2: c.y, t: i ? "no" : "yes" });
    });
    const text = q.cut
      ? [`${q.cut.axis ? "up" : "across"} < ${q.cut.at}?`]
      : q.leaf !== null
      ? [["\u25cb circle", "\u25a0 square"][q.leaf]]
      : ["?"];
    t += Draw.cell({
      k: "t" + q.id,
      x: p.x - w / 2,
      y: p.y,
      w,
      h: 66,
      cls: "round",
      t: [...text, `${q.n[0]} \u25cb  ${q.n[1]} \u25a0`, `${q.bits} bits`],
      tone: Draw.tone({ active: q.id === s.now, done: q.leaf !== null }),
    });
  }
  return (
    Draw.pic(S, S, g, "Points and cuts") +
    Draw.panel("", Draw.svg(Math.max(width * G, 220), 80 + depth * 98, e + t, { label: "Decision tree" }), {
      k: "tree",
      w: Math.max(width * G, 220),
    })
  );
};
