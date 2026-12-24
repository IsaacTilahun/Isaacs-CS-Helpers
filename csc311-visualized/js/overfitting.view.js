/* The fitted curve on the left, the two error curves on the right. */
Overfitting.view = (s) => {
  const n = (v) => Math.round(v * 10) / 10;
  const W = 430;
  const H = 300;
  const X = (x) => 10 + ((x + 1) / 2) * (W - 20);
  const Y = (y) => H / 2 - y * 84;
  let g = `<clipPath id="fit-box"><rect x="1" y="1" width="${W - 2}" height="${
    H - 2
  }"/></clipPath><rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="var(--line)"/>`;
  if (s.w) {
    let d = "";
    for (let i = 0; i <= 160; i++) {
      const x = -1 + i / 80;
      const y = Math.max(-9, Math.min(9, Overfitting.at(s.w, x)));
      d += `${i ? "L" : "M"}${n(X(x))} ${n(Y(y))}`;
    }
    g += `<path data-k="fit" clip-path="url(#fit-box)" d="${d}" fill="none" stroke="var(--strong)" stroke-width="3"/>`;
  }
  s.train.forEach(([x, y], i) => {
    const own = i - (s.train.length - s.own); // your own points come last, and can be removed
    const key = own >= 0 ? ` data-k="own${own}"` : "";
    g += `<circle${key} cx="${n(X(x))}" cy="${n(Y(y))}" r="${own >= 0 ? 7 : 5.5}" fill="var(--ink)"/>`;
  });
  for (const [x, y] of s.val)
    g += `<circle cx="${n(X(x))}" cy="${n(
      Y(y)
    )}" r="5" fill="var(--page)" stroke="var(--ink-2)" stroke-width="2"/>`;
  const EW = 366;
  const L = 34;
  const U = (EW - 146) / 8;
  const ex = (i) => L + 10 + i * U;
  const top = 0.5;
  const ey = (v) => H - 40 - (Math.min(v, top) / top) * (H - 76);
  let e = `<path d="M${L} 20V${H - 40}H${EW - 100}" fill="none" stroke="var(--ink-2)" stroke-width="1.5"/>`;
  for (const tick of [0, 0.25, top])
    e += Draw.text({ x: L - 5, y: ey(tick), t: tick, anchor: "end", cls: "small dim" });
  for (let i = 0; i < 9; i++)
    e += Draw.text({
      x: ex(i),
      y: H - 27,
      t: i + 1,
      anchor: "middle",
      cls: s.w && s.w.length - 2 === i ? "big" : "dim",
    });
  e += Draw.text({ x: ex(4), y: H - 11, t: "degree", anchor: "middle", cls: "dim" });
  [
    ["validation", 1, "active"],
    ["training", 0, ""],
  ].forEach(([name, j, tone]) => {
    if (!s.errors.length) return;
    const pts = s.errors.map((v, i) => [ex(i), ey(v[j])]);
    if (pts.length > 1) e += Draw.wire({ k: name, pts, tone, cls: "thick" });
    pts.forEach(
      ([x, y], i) =>
        (e += `<circle data-k="${name}${i}" cx="${n(x)}" cy="${n(y)}" r="${
          s.best === i + 1 && j ? 8 : 4
        }" fill="${j ? "var(--strong)" : "var(--page)"}" stroke="${
          j ? "var(--strong)" : "var(--ink)"
        }" stroke-width="2"/>`)
    );
    // An error too large for the chart gets an arrow through the top, with its value.
    s.errors.forEach((v, i) => {
      if (v[j] <= top) return;
      const x = ex(i);
      e += Draw.edge({ k: `${name}up${i}`, x1: x, y1: ey(top), x2: x, y2: 14, arrow: true, tone });
      e += Draw.text({
        k: `${name}value${i}`,
        x: x - 6,
        y: 16,
        t: v[j] > 100 ? ">100" : v[j].toFixed(1),
        anchor: "end",
        cls: "small",
      });
    });
    const [lx, ly] = pts[pts.length - 1];
    const other = ey(s.errors[s.errors.length - 1][1 - j]);
    const push = Math.abs(ly - other) < 18 ? (ly < other || (ly === other && j) ? -10 : 10) : 0;
    e += Draw.text({ k: name + "t", x: lx + 12, y: ly + push, t: name, tone });
  });
  return (
    Draw.pic(W, H, g, "Points and fitted curve", 0.76) +
    Draw.panel("Error", Draw.svg(EW, H, e, { label: "Training and validation error by degree", min: 0.8 }), {
      k: "err",
      w: EW,
      note: "lower is better",
    })
  );
};
