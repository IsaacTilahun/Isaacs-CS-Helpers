/* The diagram on top, and the tables made from it so far underneath. */
ErDiagram.view = (s) => {
  const W = 428;
  const BOX = 128;
  const middle = 24 + 0.5 * 20 * Math.max(s.a.cols.length, s.b.cols.length);
  const height = Math.max(2 * middle + 6, middle + (s.extra ? 58 : 38)); // room for the word under the diamond
  const box = (thing, x) => {
    const h = 34 + thing.cols.length * 20;
    const y = middle + 3 - h / 2;
    return (
      Draw.cell({ k: "box" + x, x, y, w: BOX, h, tone: s.fresh === thing.name ? "active" : "" }) +
      Draw.text({ x: x + BOX / 2, y: y + 16, t: thing.name, anchor: "middle", cls: "big" }) +
      thing.cols
        .map((c, i) =>
          Draw.text({
            x: x + BOX / 2,
            y: y + 38 + i * 20,
            t: i ? c : `${c} (key)`,
            anchor: "middle",
            cls: "mono",
          })
        )
        .join("")
    );
  };
  const y = middle + 3;
  const [cx, rx, ry] = [W / 2, 46, 32];
  const words = { m: "many", o: "one" };
  const isOn = s.fresh === s.verb;
  const picture =
    Draw.edge({ k: "left", x1: BOX + 2, y1: y, x2: cx - rx, y2: y }) +
    Draw.edge({ k: "right", x1: cx + rx, y1: y, x2: W - BOX - 2, y2: y }) +
    Draw.text({ x: BOX + 7, y: y - 12, t: words[s.kind[0]], cls: "small" }) +
    Draw.text({ x: W - BOX - 7, y: y - 12, t: words[s.kind[1]], anchor: "end", cls: "small" }) +
    `<path data-k="diamond" d="M${cx - rx} ${y}L${cx} ${y - ry}L${cx + rx} ${y}L${cx} ${y + ry}Z" fill="${
      isOn ? "var(--active)" : "var(--page)"
    }" stroke="${isOn ? "var(--strong)" : "var(--ink)"}" stroke-width="1.5"/>` +
    Draw.text({ x: cx, y, t: s.verb, anchor: "middle", cls: s.verb.length > 9 ? "small" : "" }) +
    (s.extra ? Draw.text({ x: cx, y: y + ry + 11, t: s.extra, anchor: "middle", cls: "mono small" }) : "") +
    box(s.a, 2) +
    box(s.b, W - BOX - 2);
  const heading = (c) => c.t + (c.isKey ? " (key)" : "") + (c.to ? ` \u2192 ${c.to}` : "");
  return (
    Draw.pic(W, height, picture, "Two boxes joined by a diamond", 0.8) +
    Draw.panel("", "", { k: "gap", w: 2000 }) +
    s.tables
      .map((t) =>
        Draw.panel(
          t.name,
          Draw.table({
            cols: t.cols.map(heading),
            rows: t.rows.map((cells, i) => ({ k: `${t.name}${i}`, tone: "", cells })),
          }),
          { k: "table-" + t.name, note: t.name === s.fresh ? "changed now" : "" }
        )
      )
      .join("")
  );
};
