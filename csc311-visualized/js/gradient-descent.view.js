/* Loss contours over (w, b) on the left, the data and line on the right. */
GradientDescent.view = (s) => {
  const S = 340;
  const P = 34;
  const box = S - P - 8;
  const fresh = s.path[s.path.length - 1];
  const n = (v) => Math.round(v * 100) / 100;
  const frame = (id) =>
    `<clipPath id="${id}"><rect x="${P}" y="8" width="${box}" height="${box}"/></clipPath><rect x="${P}" y="8" width="${box}" height="${box}" fill="none" stroke="var(--line)"/>`;
  const axis = (lo, hi, sx, sy, xName, yName) => {
    let out = "";
    const step = [1, 2, 5, 10].find((q) => (hi.x - lo.x) / q <= 7) || 10;
    const stepY = [1, 2, 5, 10].find((q) => (hi.y - lo.y) / q <= 7) || 10;
    for (let v = Math.ceil(lo.x / step) * step; v <= hi.x; v += step)
      out += Draw.text({ x: sx(v), y: S - 14, t: v, anchor: "middle", cls: "dim mono" });
    for (let v = Math.ceil(lo.y / stepY) * stepY; v <= hi.y; v += stepY)
      out += Draw.text({ x: P - 6, y: sy(v), t: v, anchor: "end", cls: "dim mono" });
    return (
      out +
      Draw.text({ x: P + box - 6, y: 8 + box - 12, t: xName, anchor: "end", cls: "big mono" }) +
      Draw.text({ x: P + 8, y: 22, t: yName, cls: "big mono" })
    );
  };

  // Square window centred on the minimum, wide enough for the starting point.
  const { best } = s;
  const reach = Math.max(2, Math.abs(s.path[0].w - best.w), Math.abs(s.path[0].b - best.b)) * 1.25;
  const wx = (w) => P + ((w - best.w + reach) / (2 * reach)) * box;
  const by = (b) => 8 + ((best.b + reach - b) / (2 * reach)) * box;
  let c = frame("clip-loss");
  let rings = "";
  for (let k = -3; k <= 5; k++) {
    // loss - floor = (high u^2 + low v^2) / 2 along the bowl's own axes.
    const lift = 0.5 * 3 ** k;
    const ra = Math.sqrt((2 * lift) / best.high);
    const rb = Math.sqrt((2 * lift) / best.low);
    const scale = box / (2 * reach);
    rings += `<ellipse cx="${n(wx(best.w))}" cy="${n(by(best.b))}" rx="${n(ra * scale)}" ry="${n(
      rb * scale
    )}" transform="rotate(${n((-best.angle * 180) / Math.PI)} ${n(wx(best.w))} ${n(
      by(best.b)
    )})" fill="none" stroke="var(--line)" stroke-width="1.5"/>`;
  }
  const mx = wx(best.w);
  const my = by(best.b);
  rings += `<path d="M${n(mx - 6)} ${n(my - 6)}l12 12M${n(mx + 6)} ${n(
    my - 6
  )}l-12 12" stroke="var(--ink)" stroke-width="2.5"/>`;
  // Keep runaway points finite; the clip hides whatever leaves the window.
  const pin = (v) => Math.max(-4000, Math.min(4000, v));
  const at = (p) => [pin(wx(p.w)), pin(by(p.b))];
  s.path.forEach((p, i) => {
    if (!i) return;
    const [x1, y1] = at(s.path[i - 1]);
    const [x2, y2] = at(p);
    const last = i === s.path.length - 1;
    const up = s.losses[i] > s.losses[i - 1] + 1e-12;
    rings += Draw.edge({
      k: "s" + i,
      x1,
      y1,
      x2,
      y2,
      tone: up ? "error" : last && s.phase === "move" ? "active" : "done",
    });
    rings += `<circle data-k="d${i - 1}" cx="${n(x1)}" cy="${n(y1)}" r="3.5" fill="var(--done-line)"/>`;
  });
  if (s.phase === "gradient") {
    const [x1, y1] = at(fresh);
    const [x2, y2] = at({ w: fresh.w - s.rate * s.g.w, b: fresh.b - s.rate * s.g.b });
    rings += Draw.edge({ k: "g", x1, y1, x2, y2, arrow: true, tone: "active" });
  }
  const [px, py] = at(fresh);
  rings += Draw.node({
    k: "now",
    x: px,
    y: py,
    r: 8,
    tone: s.phase === "up" || s.phase === "diverged" ? "error" : "active",
  });
  c += `<g clip-path="url(#clip-loss)">${rings}</g>`;
  c += axis(
    { x: best.w - reach, y: best.b - reach },
    { x: best.w + reach, y: best.b + reach },
    wx,
    by,
    "w",
    "b"
  );

  const xs = s.points.map((p) => p.x);
  const ys = s.points.map((p) => p.y);
  const lo = { x: Math.min(...xs) - 1, y: Math.min(...ys, 0) - 2 };
  const hi = { x: Math.max(...xs) + 1, y: Math.max(...ys, 0) + 2 };
  const X = (x) => P + ((x - lo.x) / (hi.x - lo.x)) * box;
  const Y = (y) => 8 + ((hi.y - y) / (hi.y - lo.y)) * box;
  const line = (x) => fresh.w * x + fresh.b;
  let d = frame("clip-fit");
  let inner = "";
  s.points.forEach(
    (p, i) =>
      (inner += `<path data-k="r${i}" d="M${n(X(p.x))} ${n(Y(p.y))}L${n(X(p.x))} ${n(
        pin(Y(line(p.x)))
      )}" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="3 3"/>`)
  );
  inner += Draw.edge({
    k: "line",
    x1: X(lo.x),
    y1: pin(Y(line(lo.x))),
    x2: X(hi.x),
    y2: pin(Y(line(hi.x))),
    tone: s.phase === "up" || s.phase === "diverged" ? "error" : "active",
  });
  s.points.forEach(
    (p, i) =>
      (inner += `<circle data-k="p${i}" cx="${n(X(p.x))}" cy="${n(Y(p.y))}" r="5" fill="var(--ink)"/>`)
  );
  d += `<g clip-path="url(#clip-fit)">${inner}</g>` + axis(lo, hi, X, Y, "x", "y");

  const f = (v) => (Math.abs(v) >= 1e5 ? v.toExponential(1) : v.toFixed(3)).replace("-", "\u2212");
  const loss = s.losses[s.losses.length - 1];
  return (
    Draw.panel("Loss for each (w, b)", Draw.svg(S, S, c, { label: "Loss contours" }), { w: S, k: "loss" }) +
    Draw.panel("The line so far", Draw.svg(S, S, d, { label: "Data and fitted line" }), { w: S, k: "fit" }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Loss", { t: f(loss), tone: s.phase === "up" || s.phase === "diverged" ? "error" : "" }],
        ["Lowest possible loss", f(best.floor)],
      ]),
      { k: "facts", w: 2000 }
    )
  );
};
