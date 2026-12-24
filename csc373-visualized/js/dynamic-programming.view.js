/* The table with arrows to the cells it depends on, plus the running answer. */
DynamicProgramming.view = (s) => {
  const knap = s.problem === "knapsack";
  const CH = 48;
  const X = knap ? 70 : 44;
  const CW = Math.max(36, Math.min(54, (486 - X) / s.cols.length));
  const Y = 44;
  const cx = (j) => X + j * CW + CW / 2;
  const cy = (i) => Y + i * CH + CH / 2;
  const on = new Set(s.path.map((p) => p.join()));
  const cur = s.cur && s.cur.join();
  const deps = new Set(s.options.map((o) => o.at.join()));
  let g = "";

  s.cols.forEach(
    (c, j) =>
      (g += Draw.text({
        x: cx(j),
        y: 26,
        t: c,
        anchor: "middle",
        cls: "big mono",
        tone: s.cur && s.cur[1] === j ? "active" : "",
      }))
  );
  s.rows.forEach(
    (r, i) =>
      (g += Draw.text({
        x: X - 14,
        y: cy(i),
        t: r,
        anchor: "end",
        cls: knap ? "" : "big mono",
        tone: s.cur && s.cur[0] === i ? "active" : "",
      }))
  );
  if (knap) g += Draw.text({ x: X - 14, y: 26, t: "room", anchor: "end", cls: "dim" });

  s.table.forEach((row, i) =>
    row.forEach((v, j) => {
      const id = `${i},${j}`;
      g += Draw.cell({
        k: id,
        x: X + j * CW,
        y: Y + i * CH,
        w: CW,
        h: CH,
        cls: deps.has(id) ? "dep" : "",
        t: v === null ? "" : v,
        tone: Draw.tone({ active: id === cur, done: on.has(id) }),
      });
    })
  );
  for (const o of s.options) {
    const [i, j] = o.at;
    const [ci, cj] = s.cur;
    // Leave from the edge of the current cell and stop short of the number.
    g += Draw.edge({
      k: "dep" + o.name.split(" ")[0],
      x1: cx(cj),
      y1: cy(ci),
      x2: cx(j),
      y2: cy(i),
      r1: 13,
      r2: 12,
      bend: i === ci - 1 && Math.abs(cj - j) > 1 ? 10 : 0,
      arrow: true,
      tone: o.chosen ? "active" : "",
      dash: !o.chosen,
    });
  }

  const W = X + s.cols.length * CW + 4;
  const H = Y + s.rows.length * CH + 4;
  let side = "";
  if (knap)
    side += Draw.panel(
      "Items",
      Draw.table({
        cols: ["Item", "Weight", "Value"],
        rows: s.items.map((it, i) => ({
          k: "it" + i,
          tone: Draw.tone({
            done: s.solution.includes(i + 1),
            active: s.phase === "fill" && s.cur[0] === i + 1,
          }),
          cells: [i + 1, it.weight, it.value],
        })),
      }),
      { k: "items" }
    );
  if (s.phase === "fill")
    side += Draw.panel(
      "Options for this cell",
      Draw.table({
        cols: ["Choice", "Total"],
        rows: s.options.map((o, i) => ({
          k: "op" + i,
          tone: o.chosen ? "active" : "",
          cells: [o.name, `${o.base} + ${o.add} = ${o.total}`],
        })),
      }),
      { k: "options" }
    );
  if (!knap && s.solution.length)
    side += Draw.panel(
      "Edits",
      Draw.table({
        cols: ["From", "To", "Edit"],
        rows: s.solution.map((e, i) => ({
          k: "ed" + (s.solution.length - i),
          tone: e.kind === "keep" ? "" : "done",
          cells: [e.from || "\u00a0", e.to || "\u00a0", e.kind],
        })),
      }),
      { k: "edits" }
    );
  return (
    Draw.panel(
      knap ? "Best value" : "Fewest edits",
      Draw.svg(W, H, g, { label: "Dynamic programming table" }),
      { k: "table", w: W }
    ) + `<div class="side" data-k="side">${side}</div>`
  );
};
