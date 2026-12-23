/* Dependencies, the closure so far, and the tree of relations. */
Bcnf.view = (s) => {
  const fds = s.fds.map((f, i) => ({ k: "fd" + i, tone: s.lost && s.lost.includes(i) ? "error" : i === s.fd ? (s.phase === "decompose" ? "error" : "active") : "", cells: [f.from, "\u2192", f.to] }));
  const letters = [...s.attrs].map((c) => ({ k: c, t: c, tone: !s.closure || !s.closure.set.includes(c) ? "" : s.phase === "closure" && s.added.includes(c) ? "active" : "done" }));

  const kids = (r) => s.relations.filter((q) => q.parent === r.id);
  const { pos, width, depth } = Draw.layoutTree(s.relations[0], kids);
  const GX = 122, GY = 84, W = Math.max(330, width * GX + 10), H = 50 + Math.max(depth, 1) * GY + 14;
  const off = (W - width * GX) / 2 + GX / 2;
  const at = (r) => ({ x: off + pos.get(r).x * GX, y: 26 + pos.get(r).depth * GY });
  let g = "";
  for (const r of s.relations)
    for (const c of kids(r)) g += Draw.edge({ k: "e" + c.id, x1: at(r).x, y1: at(r).y + 19, x2: at(c).x, y2: at(c).y - 21, arrow: true, t: c.via, tone: r.id === s.current ? "active" : "" });
  for (const r of s.relations) {
    const tone = r.status === "violates" ? "error" : r.id === s.current ? "active" : r.status === "bcnf" ? "done" : r.status === "split" ? "mute" : "";
    g += Draw.cell({ k: "r" + r.id, x: at(r).x - 48, y: at(r).y - 19, w: 96, h: 38, t: r.attrs, tone });
  }
  return (
    Draw.panel("Dependencies", fds.length ? Draw.table({ cols: ["This", "", "determines"], rows: fds }) : Draw.chips([], "none given"), { k: "fds" }) +
    `<div class="side" data-k="side">` +
    Draw.panel(s.closure ? `Closure of ${s.closure.of}` : "Closure", Draw.chips(letters), { k: "closure", note: s.closure ? `${s.closure.of}\u207a = ${s.closure.set}` : "" }) +
    Draw.panel("Relations", Draw.svg(W, H, g, { label: "Decomposition tree" }), { k: "tree", w: W }) +
    `</div>`
  );
};
