/* One row of bits per number, under the place values. Tinted bits are 1s. */
TwosComplement.view = (s) => {
  const B = 64;
  const X = 100;
  const W = X + 4 * (B + 8) + 110;
  const x = (i) => X + i * (B + 8);
  const m = (n) => String(n).replace("-", "\u2212");
  let g = Draw.text({ x: X - 18, y: 14, t: "worth", anchor: "end", cls: "dim" });
  TwosComplement.PLACE.forEach(
    (p, i) => (g += Draw.text({ x: x(i) + B / 2, y: 14, t: m(p), anchor: "middle", cls: "big" }))
  );
  const top = s.op === "add" ? 58 : 34;
  if (s.op === "add")
    s.carry.slice(0, 4).forEach((c, i) => {
      if (c && i)
        g += Draw.text({
          k: "c" + i,
          x: x(i - 1) + B / 2,
          y: 42,
          t: "carry 1",
          anchor: "middle",
          cls: "small dim",
        });
    });
  s.rows.forEach((r, j) => {
    const y = top + j * 70;
    const last = j === s.rows.length - 1;
    g += Draw.text({ k: "l" + j, x: X - 18, y: y + 26, t: r.label, anchor: "end", cls: "big" });
    r.bits.forEach(
      (b, i) =>
        (g += Draw.cell({
          k: `b${j}-${i}`,
          x: x(i),
          y,
          w: B,
          h: 52,
          t: b ?? "",
          cls: "huge" + (b === null ? " loose" : ""),
          tone: Draw.tone({ active: s.col === i, error: last && s.bad, done: b }),
        }))
    );
    if (!r.bits.includes(null))
      g += Draw.text({
        k: "v" + j,
        x: x(4) + 10,
        y: y + 26,
        t: `= ${m(TwosComplement.valueOf(r.bits))}`,
        cls: "big",
        tone: last && s.bad ? "error" : "",
      });
  });
  return Draw.pic(W, top + 3 * 70, g, "Bits and their place values");
};
