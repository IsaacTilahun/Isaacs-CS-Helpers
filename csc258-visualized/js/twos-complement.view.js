/* One row of bits per number, under what each place is worth. */
TwosComplement.view = (s) => {
  const size = s.width === 4 ? 62 : 42;
  const left = 70;
  const right = 76;
  const top = 58;
  const rowHeight = 62;
  const x = (i) => left + i * (size + 4);
  const middle = (i) => x(i) + size / 2;
  const minus = (n) => String(n).replace("-", "\u2212");

  let g = Draw.text({ x: left - 12, y: 14, t: "worth", anchor: "end", cls: "dim" });
  TwosComplement.placesOf(s.width).forEach((place, i) => {
    g += Draw.text({ x: middle(i), y: 14, t: minus(place), anchor: "middle", cls: "big" });
    if (i && s.carry[i])
      g += Draw.text({ k: "c" + i, x: middle(i - 1), y: 42, t: "+1", anchor: "middle", cls: "dim" });
  });

  s.rows.forEach((row, r) => {
    const y = top + r * rowHeight;
    const isLast = r === s.rows.length - 1;
    const inUse = !s.adding.length || s.adding.includes(r) || isLast;
    g += Draw.text({
      k: "l" + r,
      x: left - 12,
      y: y + 24,
      t: row.label,
      anchor: "end",
      cls: inUse ? "big" : "dim",
    });
    row.bits.forEach((bit, i) => {
      g += Draw.cell({
        k: `b${r}-${i}`,
        x: x(i),
        y,
        w: size,
        h: 48,
        t: bit ?? "",
        cls: "huge" + (bit === null ? " loose" : ""),
        tone: Draw.tone({ mute: !inUse, active: s.column === i, error: isLast && s.bad, done: bit }),
      });
    });
    if (!row.bits.includes(null))
      g += Draw.text({
        k: "v" + r,
        x: x(s.width) + 6,
        y: y + 24,
        t: `= ${minus(TwosComplement.valueOf(row.bits))}`,
        cls: inUse ? "big" : "dim",
        tone: isLast && s.bad ? "error" : "",
      });
  });
  return Draw.pic(x(s.width) + right, top + 5 * rowHeight, g, "Bits and what each place is worth", 0.62);
};
