/* The points, the turning line, and where each point lands on it. */
Pca.view = (s) => {
  const S = 420;
  const U = 40;
  const n = (v) => Math.round(v * 10) / 10;
  const X = (v) => 10 + v * U;
  const Y = (v) => S - 10 - v * U;
  let g = `<clipPath id="pca-box"><rect x="1" y="1" width="${S - 2}" height="${
    S - 2
  }"/></clipPath><path d="M10 10V${S - 10}H${S - 10}" fill="none" stroke="var(--line)" stroke-width="1.5"/>`;
  let marks = "";
  if (s.th !== null) {
    const c = Math.cos(s.th);
    const d = Math.sin(s.th);
    const [mx, my] = s.about;
    g += `<path data-k="line" clip-path="url(#pca-box)" d="M${n(X(mx - 15 * c))} ${n(Y(my - 15 * d))}L${n(
      X(mx + 15 * c)
    )} ${n(Y(my + 15 * d))}" stroke="var(--strong)" stroke-width="3"/>`;
    s.pts.forEach(([x, y], i) => {
      const t = (x - mx) * c + (y - my) * d;
      const px = mx + t * c;
      const py = my + t * d;
      if (s.gaps)
        g += `<path data-k="g${i}" clip-path="url(#pca-box)" d="M${n(X(x))} ${n(Y(y))}L${n(X(px))} ${n(
          Y(py)
        )}" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      marks += `<circle data-k="m${i}" clip-path="url(#pca-box)" cx="${n(X(px))}" cy="${n(Y(py))}" r="${
        s.flat ? 7 : 4.5
      }" fill="var(--strong)"/>`;
    });
  }
  s.pts.forEach(
    ([x, y], i) =>
      (g += `<circle data-k="p${i}" cx="${n(X(x))}" cy="${n(Y(y))}" r="6.5" fill="var(--page)" stroke="${
        s.flat ? "var(--line)" : "var(--ink)"
      }" stroke-width="2"/>`)
  );
  g += marks;
  if (s.about) {
    const [x, y] = [X(s.about[0]), Y(s.about[1])];
    g += `<path data-k="mid" d="M${n(x - 8)} ${n(y)}h16M${n(x)} ${n(
      y - 8
    )}v16" stroke="var(--ink)" stroke-width="3"/>`;
  }
  const rows = s.tried.map(([d, p], i) => ({
    k: "t" + d,
    tone: s.best === null && i === s.tried.length - 1 ? "active" : "",
    cells: [`${d}\u00b0`, `${p}%`, `${100 - p}%`],
  }));
  if (s.best !== null)
    rows.push({
      k: "best",
      tone: "active",
      cells: [`${Math.round((s.th * 180) / Math.PI)}\u00b0`, `${s.best}%`, `${100 - s.best}%`],
    });
  return (
    Draw.pic(S, S, g, "Points and a line", 0.76) +
    (rows.length
      ? Draw.panel(
          s.centre ? "Spread" : "Squared distance from (0, 0)",
          Draw.table({ cols: ["angle", "kept", "lost"], rows }),
          { k: "tried" }
        )
      : "")
  );
};
