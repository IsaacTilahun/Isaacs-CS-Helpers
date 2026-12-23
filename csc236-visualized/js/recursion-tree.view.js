/* The tree on the left; on the same rows, bars for the work per level. */
RecursionTree.view = (s) => {
  const TW = 392, GY = 58, TOP = 48, BX = 470, BW = 160, W = 716;
  const y = (i) => TOP + i * GY;
  const H = y(s.levels.length - 1) + 40;
  const most = Math.max(...s.levels.map((l) => l.total));
  const f = (v) => v.toLocaleString("en");
  let g = Draw.text({ x: 0, y: 8, t: "Problems, labelled with their size", cls: "dim" }) + Draw.text({ x: BX, y: 8, t: "Work on this level", cls: "dim" });
  g += Draw.text({ x: 404, y: 8, t: "Count", cls: "dim" });
  let edges = "", nodes = "";
  for (const l of s.levels.slice(0, s.shown)) {
    const now = s.phase === "expand" && l.i === s.shown - 1;
    const tone = now ? "active" : "done";
    const x = (j, count) => ((j + 0.5) * TW) / count;
    if (l.count > 27) nodes += Draw.cell({ k: "band" + l.i, x: 2, y: y(l.i) - 13, w: TW - 4, h: 26, t: `${f(l.count)} problems of size ${l.size}`, tone, cls: "small" });
    else {
      const r = l.count <= 9 ? 16 : l.count <= 16 ? 10 : 6;
      for (let j = 0; j < l.count; j++) {
        if (l.i) {
          const up = s.levels[l.i - 1], ur = up.count <= 9 ? 16 : up.count <= 16 ? 10 : 6;
          edges += Draw.edge({ k: `e${l.i}-${j}`, x1: x(Math.floor(j / s.a), up.count), y1: y(l.i - 1) + ur, x2: x(j, l.count), y2: y(l.i) - r, tone: now ? "active" : "" });
        }
        nodes += Draw.node({ k: `n${l.i}-${j}`, x: x(j, l.count), y: y(l.i), r, t: r >= 16 ? l.size : "", tone, cls: "small" });
      }
      if (l.count > 9) nodes += Draw.text({ k: "size" + l.i, x: TW / 2, y: y(l.i) + r + 10, t: `each of size ${l.size}`, anchor: "middle", cls: "dim" });
    }
    nodes += Draw.text({ k: "c" + l.i, x: 404, y: y(l.i), t: f(l.count), cls: "mono" });
    nodes += Draw.cell({ k: "bar" + l.i, x: BX, y: y(l.i) - 13, w: Math.max(3, (l.total / most) * BW), h: 26, tone });
    nodes += Draw.text({ k: "w" + l.i, x: BX + (l.total / most) * BW + 10, y: y(l.i), t: f(l.total), cls: "mono" });
  }
  return (
    Draw.panel("", Draw.svg(W, H, edges + nodes + g, { label: "Recursion tree with work per level" }), { k: "tree", w: W }) +
    Draw.panel("", Draw.facts([
      ["Total so far", { t: f(s.sum), tone: s.phase === "sum" ? "active" : "" }],
      ["Ratio between levels", { t: `${s.a}/${s.b ** s.k}`, tone: s.phase === "ratio" ? "active" : "" }],
      ["Case", s.verdict ? { t: `${s.verdict.rule}, ${s.verdict.name.toLowerCase()}`, tone: "active" } : "\u2013"],
      ["T(n)", s.verdict ? { t: s.verdict.theta, tone: "active" } : "\u2013"],
    ]), { k: "facts", w: 2000 })
  );
};
