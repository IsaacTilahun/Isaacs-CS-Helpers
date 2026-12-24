/* The array, and one bar per append for what it cost. */
DynamicArray.view = (s) => {
  const B = s.cap > 99 ? 36 : Math.max(26, Math.min(34, 740 / Math.max(s.cap, 16)));
  let a = "";
  for (let i = 0; i < s.cap; i++) {
    const full = i < s.len;
    const isNewest = i === s.len - 1 && !s.finished;
    const tone = Draw.tone({ active: s.copying ? full : isNewest, done: full && !s.copying });
    a += Draw.cell({
      k: "c" + i,
      x: 2 + i * B,
      y: 2,
      w: B,
      h: 40,
      cls: full ? "" : "loose",
      t: full ? i + 1 : "",
      tone,
    });
  }
  const top = Math.max(18, ...s.costs);
  const H = 170;
  const U = Math.max(34, 700 / Math.max(s.n, 12));
  const y = (v) => (v / top) * (H - 30);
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
    Draw.panel("The array", Draw.svg(Math.max(s.cap * B + 4, 200), 46, a, { label: "Array" }), {
      k: "array",
      w: 2000,
      note: `${s.len} of ${s.cap} slots used`,
    }) +
    Draw.panel("Cost of each append", Draw.svg(s.n * U + 8, H + 26, g, { label: "Cost of each append" }), {
      k: "bars",
      w: 2000,
    }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Writes so far", s.total],
        ["Per append", s.costs.length && !s.copying ? (s.total / s.costs.length).toFixed(2) : "\u2013"],
      ]),
      { k: "facts", w: 2000 }
    )
  );
};
