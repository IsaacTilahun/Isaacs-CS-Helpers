/* The array, and one bar per append for what it cost. */
DynamicArray.view = (s) => {
  const B = s.cap > 99 ? 38 : 30;
  const PER_ROW = 16;
  const ROW = 42;
  const rows = (slots) => Math.ceil(slots / PER_ROW);
  const place = (i) => ({ x: 2 + (i % PER_ROW) * B, y: 2 + Math.floor(i / PER_ROW) * ROW });
  // While copying, the old array stays in view above the new one.
  const top = s.copying ? rows(s.old) * ROW + 12 : 0;
  let a = "";
  for (let i = 0; s.copying && i < s.old; i++)
    a += Draw.cell({ k: "o" + i, ...place(i), w: B, h: 34, t: i + 1, tone: "done" });
  for (let i = 0; i < s.cap; i++) {
    const full = i < s.len;
    const isNewest = i === s.len - 1 && !s.finished;
    const tone = Draw.tone({ active: s.copying ? full : isNewest, done: full && !s.copying });
    a += Draw.cell({
      k: "c" + i,
      x: place(i).x,
      y: top + place(i).y,
      w: B,
      h: 34,
      cls: full ? "" : "loose",
      t: full ? i + 1 : "",
      tone,
    });
  }
  const most = Math.max(18, ...s.costs);
  const H = 130;
  const U = Math.max(24, Math.min(50, 484 / s.n));
  const y = (v) => (v / most) * (H - 30);
  let g = `<path d="M0 ${H}H${s.n * U + 6}" stroke="var(--ink-2)" stroke-width="1.5"/>`;
  s.costs.forEach((c, i) => {
    const h = y(c);
    const last = i === s.costs.length - 1 && !s.finished;
    g += Draw.cell({
      k: "b" + i,
      x: 4 + i * U,
      y: H - h,
      w: U - 8,
      h,
      cls: "flat",
      tone: last ? "active" : "done",
    });
    g += Draw.text({
      x: 4 + i * U + (U - 8) / 2,
      y: H - h - 11,
      t: c,
      anchor: "middle",
      cls: c > 1 ? "" : "dim",
    });
    g += Draw.text({ x: 4 + i * U + (U - 8) / 2, y: H + 14, t: i + 1, anchor: "middle", cls: "small dim" });
  });
  return (
    Draw.panel("The array", Draw.svg(PER_ROW * B + 4, top + rows(s.cap) * ROW, a, { label: "Array" }), {
      k: "array",
      w: 2000,
      note: `${s.len} of ${s.cap} slots used`,
    }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Writes so far", s.total],
        ["Per append", s.costs.length && !s.copying ? (s.total / s.costs.length).toFixed(2) : "\u2013"],
      ]),
      { k: "facts", w: 2000 }
    ) +
    Draw.panel("Cost of each append", Draw.svg(s.n * U + 8, H + 26, g, { label: "Cost of each append" }), {
      k: "bars",
      w: 2000,
    })
  );
};
