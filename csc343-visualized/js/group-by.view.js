/* The query with the running clause marked, then the rows it is working on. */
GroupBy.view = (s) => {
  const lines = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING"].filter((c) => s.text[c]);
  let q = "";
  lines.forEach((c, i) => {
    const on = c === s.clause;
    q += Draw.cell({
      k: "bg" + c,
      x: 0,
      y: i * 34,
      w: 400,
      h: 32,
      cls: on ? "" : "plain",
      tone: on ? "active" : "",
    });
    q +=
      Draw.text({ k: "c" + c, x: 10, y: i * 34 + 16, t: c, cls: "big" + (on ? " lit" : "") }) +
      Draw.text({ k: "t" + c, x: 106, y: i * 34 + 16, t: s.text[c], cls: "mono" + (on ? " lit" : "") });
  });
  const cols = ["student", "course", "grade"];
  const rows = [];
  let last = null;
  s.rows.forEach(({ id, r }) => {
    const g = s.groups ? s.groups.indexOf(r[s.key]) : -1;
    const first = s.groups && r[s.key] !== last;
    last = r[s.key];
    const bad = s.drop.includes(id) || s.gone.includes(r[s.key]);
    rows.push({
      k: "r" + id,
      tone: Draw.tone({ error: bad, done: s.groups && g % 2 === 0 }),
      cells: [
        ...r.map((v) => v ?? "NULL"),
        ...(s.groups ? [first ? s.rows.filter((x) => x.r[s.key] === r[s.key]).length : ""] : []),
      ],
    });
  });
  return (
    Draw.panel("", Draw.svg(402, lines.length * 34, q, { label: "Query" }), { k: "query", w: 402 }) +
    Draw.panel(
      s.groups ? "Groups" : "Rows",
      Draw.table({ cols: s.groups ? [...cols, "rows in group"] : cols, rows, empty: "no rows" }),
      { k: "rows" }
    ) +
    (s.out
      ? Draw.panel(
          "Result",
          Draw.table({
            cols: [cols[s.key], "count", "avg"],
            rows: s.out.map((r) => ({ k: r[0], cells: r })),
            empty: "no rows",
          }),
          { k: "out" }
        )
      : "")
  );
};
