/* The map in Gray code order, with the current group filled in. */
KMap.view = (s) => {
  const B = 66;
  const X = 74;
  const Y = 62;
  const rowBits = s.n - 2;
  const rows = rowBits === 1 ? [0, 1] : KMap.GRAY;
  const bin = (v, n) => v.toString(2).padStart(n, "0");
  let g =
    Draw.text({ x: X + 2 * B, y: 12, t: s.n === 3 ? "B C" : "C D", anchor: "middle", cls: "big" }) +
    Draw.text({
      x: 14,
      y: Y + (rows.length * B) / 2,
      t: s.n === 3 ? "A" : "AB",
      anchor: "middle",
      cls: "big",
    });
  KMap.GRAY.forEach(
    (c, i) => (g += Draw.text({ x: X + i * B + B / 2, y: 42, t: bin(c, 2), anchor: "middle", cls: "dim" }))
  );
  rows.forEach((r, j) => {
    g += Draw.text({ x: X - 14, y: Y + j * B + B / 2, t: bin(r, rowBits), anchor: "end", cls: "dim" });
    KMap.GRAY.forEach((c, i) => {
      const v = (r << 2) | c;
      const one = s.ones.includes(v);
      const tone = Draw.tone({
        active: s.now && s.now.cells.includes(v),
        done: s.groups.some((h) => h.cells.includes(v)),
      });
      g += Draw.cell({
        k: "c" + v,
        x: X + i * B,
        y: Y + j * B,
        w: B,
        h: B,
        t: one ? "1" : "0",
        cls: one ? "huge" : "",
        tone,
      });
    });
  });
  const terms = s.groups.map((h, i) => ({
    k: "g" + i,
    t: h.term,
    tone: s.now && i === s.groups.length - 1 ? "active" : "done",
  }));
  return (
    Draw.pic(X + 4 * B + 4, Y + rows.length * B + 4, g, "Karnaugh map") +
    Draw.panel("F is the OR of", Draw.chips(terms, "nothing yet"), { k: "terms" })
  );
};
