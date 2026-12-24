/* The map in Gray code order, with a line around every group. */

/**
 * The rectangles a group is made of, as [row, column, height, width]. A group
 * that wraps around an edge comes out as two or four of them.
 */
KMap.blocks = (cells, n) => {
  const runs = (places) =>
    places.reduce((out, place) => {
      const last = out.at(-1);
      if (last && last[0] + last[1] === place) last[1]++;
      else out.push([place, 1]);
      return out;
    }, []);
  const rows = n === 3 ? [0, 1] : KMap.GRAY;
  const down = runs(rows.flatMap((r, i) => (cells.some((v) => v >> 2 === r) ? [i] : [])));
  const across = runs(KMap.GRAY.flatMap((c, i) => (cells.some((v) => (v & 3) === c) ? [i] : [])));
  return down.flatMap(([row, height]) => across.map(([column, width]) => [row, column, height, width]));
};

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
  s.groups.forEach((group, i) => {
    const inset = 4 + (i % 4) * 5; // so that groups that overlap can be told apart
    const isNow = s.now && i === s.groups.length - 1;
    KMap.blocks(group.cells, s.n).forEach(([row, column, height, width], part) => {
      g += `<rect data-k="group${i}-${part}" x="${X + column * B + inset}" y="${
        Y + row * B + inset
      }" width="${width * B - 2 * inset}" height="${
        height * B - 2 * inset
      }" rx="16" fill="none" stroke="var(--ink)" stroke-width="${isNow ? 3.5 : 1.5}"/>`;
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
