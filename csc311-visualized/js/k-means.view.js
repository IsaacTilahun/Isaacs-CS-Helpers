/* Points drawn with their cluster's shape, joined to their centre. */
KMeans.view = (s) => {
  const S = 400;
  const P = 30;
  const box = S - P - 10;
  const n = (v) => Math.round(v * 100) / 100;
  const X = (x) => P + (x / 10) * box;
  const Y = (y) => 10 + ((10 - y) / 10) * box;
  const SHAPES = [
    (r) => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`,
    (r) => `M${-r} ${-r}H${r}V${r}H${-r}Z`,
    (r) => `M0 ${-r * 1.25}L${r * 1.2} ${r * 0.85}H${-r * 1.2}Z`,
    (r) => `M0 ${-r * 1.35}L${r * 1.35} 0L0 ${r * 1.35}L${-r * 1.35} 0Z`,
    (r) => `M0 ${r * 1.25}L${r * 1.2} ${-r * 0.85}H${-r * 1.2}Z`,
    (r) => `M${-r * 1.15} 0L${-r * 0.6} ${-r}H${r * 0.6}L${r * 1.15} 0L${r * 0.6} ${r}H${-r * 0.6}Z`,
    (r) => `M0 ${-r * 1.15}L${r * 1.1} ${-r * 0.35}L${r * 0.7} ${r}H${-r * 0.7}L${-r * 1.1} ${-r * 0.35}Z`,
    (r) =>
      `M${-r * 0.45} ${-r * 1.15}H${r * 0.45}V${-r * 0.45}H${r * 1.15}V${r * 0.45}H${r * 0.45}V${r * 1.15}H${
        -r * 0.45
      }V${r * 0.45}H${-r * 1.15}V${-r * 0.45}H${-r * 0.45}Z`,
  ];
  const NAMES = [
    "circle",
    "square",
    "triangle",
    "diamond",
    "upside-down triangle",
    "hexagon",
    "pentagon",
    "cross",
  ];
  const mark = (k, x, y, shape, r, fill, stroke, w) =>
    `<g data-k="${k}" style="transform:translate(${n(x)}px,${n(y)}px)"><path d="${shape(
      r
    )}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/></g>`;
  const bad = s.phase === "end" && s.cost - s.best >= 0.05;

  let g = `<rect x="${P}" y="10" width="${box}" height="${box}" fill="none" stroke="var(--line)"/>`;
  for (let v = 0; v <= 10; v += 2)
    g +=
      Draw.text({ x: X(v), y: S - 8, t: v, anchor: "middle", cls: "dim mono" }) +
      Draw.text({ x: P - 6, y: Y(v), t: v, anchor: "end", cls: "dim mono" });
  s.points.forEach((p, i) => {
    if (s.owner[i] === null) return;
    const c = s.centres[s.owner[i]];
    g += Draw.edge({
      k: "l" + i,
      x1: X(p[0]),
      y1: Y(p[1]),
      x2: X(c[0]),
      y2: Y(c[1]),
      cls: "thin",
      tone: s.changed.includes(i) ? "active" : "",
    });
  });
  if (s.previous)
    s.previous.forEach((q, j) => {
      const c = s.centres[j];
      if (KMeans.d2(q, c) > 0.001)
        g +=
          mark("old" + j, X(q[0]), Y(q[1]), SHAPES[j], 9, "none", "var(--ink-2)", 1.5) +
          Draw.edge({
            k: "mv" + j,
            x1: X(q[0]),
            y1: Y(q[1]),
            x2: X(c[0]),
            y2: Y(c[1]),
            r2: 14,
            arrow: true,
            tone: "active",
          });
    });
  s.points.forEach((p, i) => {
    const o = s.owner[i];
    const hot = s.changed.includes(i);
    g += mark(
      "p" + i,
      X(p[0]),
      Y(p[1]),
      o === null ? SHAPES[0] : SHAPES[o],
      o === null ? 4 : 6,
      hot ? "var(--active)" : "var(--page)",
      hot ? "var(--active-line)" : "var(--ink)",
      hot ? 3 : 1.75
    );
  });
  s.centres.forEach((c, j) => {
    const hot = s.phase === "update" && KMeans.d2(c, s.previous[j]) > 0.001;
    g += mark(
      "c" + j,
      X(c[0]),
      Y(c[1]),
      SHAPES[j],
      12,
      hot ? "var(--active)" : bad ? "var(--error-line)" : "var(--ink)",
      hot ? "var(--active-line)" : "var(--page)",
      hot ? 3 : 2
    );
    g += `<g data-k="cn${j}" style="transform:translate(${n(X(c[0]))}px,${n(
      Y(c[1])
    )}px)"><text dy=".38em" text-anchor="middle" style="fill:${
      hot ? "var(--ink)" : "var(--page)"
    };font-weight:700">${j + 1}</text></g>`;
  });

  const rows = s.centres.map((c, j) => ({
    k: "r" + j,
    cells: [
      `${j + 1}\u00a0${NAMES[j]}`,
      `(${c[0].toFixed(1)},\u00a0${c[1].toFixed(1)})`,
      s.owner.filter((o) => o === j).length,
    ],
  }));
  return (
    Draw.panel("Points and centres", Draw.svg(S, S, g, { label: "Clusters", min: 0.78 }), {
      w: S,
      k: "plot",
      note: "large numbered shapes are centres",
    }) +
    `<div class="side" data-k="side">` +
    Draw.panel("Clusters", Draw.table({ cols: ["Cluster", "Centre", "Points"], rows }), { k: "clusters" }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Round", s.round],
        [
          "Cost",
          {
            t: s.cost === null ? "\u2013" : s.cost.toFixed(1),
            tone: Draw.tone({ error: bad, active: s.phase === "assign" || s.phase === "update" }),
          },
        ],
        ...(s.best === null ? [] : [["Best known cost", s.best.toFixed(1)]]),
      ]),
      { k: "facts" }
    ) +
    `</div>`
  );
};
