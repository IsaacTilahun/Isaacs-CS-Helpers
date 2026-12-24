/* A scatter of circles and squares, and the ring that holds the k nearest. */
Knn.view = (s) => {
  const S = 420;
  const P = 8;
  const U = (S - 2 * P) / 10;
  const X = (v) => P + v * U;
  const Y = (v) => S - P - v * U;
  const n = (v) => Math.round(v * 10) / 10;
  let g = `<clipPath id="knn-box"><rect x="${P}" y="${P}" width="${S - 2 * P}" height="${
    S - 2 * P
  }"/></clipPath>`;
  if (s.map) {
    const N = s.points.length > 40 ? 34 : 50;
    const q = 10 / N;
    let d = "";
    for (let r = 0; r < N; r++) {
      let from = null;
      for (let c = 0; c <= N; c++) {
        const on = c < N && Knn.classify(s.points, (c + 0.5) * q, (r + 0.5) * q, s.k);
        if (on && from === null) from = c;
        if (!on && from !== null) {
          d += `M${n(X(from * q))} ${n(Y(r * q))}H${n(X(c * q))}V${n(Y((r + 1) * q))}H${n(X(from * q))}Z`;
          from = null;
        }
      }
    }
    g += `<path data-k="map" d="${d || "M0 0"}" fill="var(--done)"/>`;
  }
  g += `<rect x="${P}" y="${P}" width="${S - 2 * P}" height="${
    S - 2 * P
  }" fill="none" stroke="var(--line)"/>`;
  const far = s.shown.length ? s.shown[s.shown.length - 1].d : 0;
  if (far)
    g += `<circle data-k="ring" clip-path="url(#knn-box)" cx="${n(X(s.x))}" cy="${n(Y(s.y))}" r="${n(
      far * U + 10
    )}" fill="none" stroke="var(--strong)" stroke-width="2" stroke-dasharray="5 5"/>`;
  const inside = s.shown.map((p) => p.i);
  if (s.shown.length <= 9)
    for (const p of s.shown) {
      const [a, b] = s.points[p.i];
      g += Draw.edge({ k: "l" + p.i, x1: X(s.x), y1: Y(s.y), x2: X(a), y2: Y(b), r2: 8 });
    }
  s.points.forEach(([a, b, c], i) => {
    const on = inside.includes(i);
    const look = `fill="${on ? "var(--active)" : "var(--page)"}" stroke="${
      on ? "var(--active)" : "var(--ink)"
    }" stroke-width="2"`;
    g += c
      ? `<rect data-k="p${i}" x="${n(X(a) - 7)}" y="${n(Y(b) - 7)}" width="14" height="14" ${look}/>`
      : `<circle data-k="p${i}" cx="${n(X(a))}" cy="${n(Y(b))}" r="8" ${look}/>`;
  });
  const x = X(s.x);
  const y = Y(s.y);
  g += `<g data-k="new"><circle cx="${n(x)}" cy="${n(y)}" r="16" fill="transparent"/><path d="M${n(
    x - 8
  )} ${n(y - 8)}l16 16M${n(x + 8)} ${n(y - 8)}l-16 16" stroke="var(--page)" stroke-width="8"/><path d="M${n(
    x - 8
  )} ${n(y - 8)}l16 16M${n(x + 8)} ${n(y - 8)}l-16 16" stroke="var(--ink)" stroke-width="3.5"/></g>`;
  return (
    Draw.pic(S, S, g, "Points and the new point", 0.76) +
    Draw.panel(
      "Votes",
      Draw.table({
        cols: ["class", "votes"],
        rows: ["\u25cb circle", "\u25a1 square"].map((t, i) => ({
          k: t,
          tone: s.result === i ? "active" : "",
          cells: [t, s.votes[i]],
        })),
      }),
      { k: "votes" }
    )
  );
};
