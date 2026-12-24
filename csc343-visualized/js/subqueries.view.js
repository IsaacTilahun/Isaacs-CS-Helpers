/* Outer table, inner table with the rows it used, and the result. */
Subqueries.view = (s) => {
  const grades = s.query === "once" || s.query === "each";
  const outer = s.outer.map((r, j) => ({
    k: "o" + j,
    tone: Draw.tone({
      active: j === s.i,
      done: s.done[j] === "in",
      error: s.done[j] === "unknown",
      mute: s.done[j],
    }),
    cells: r,
  }));
  const inner = s.inner.map((r, j) => ({
    k: "i" + j,
    tone: s.used.includes(j) ? "active" : "",
    cells: r.map((v) => v ?? "NULL"),
  }));
  const cols = ["student", "course", "grade"];
  const title = { once: "Average", each: "Average for this course", exists: "Found", notin: "The list" }[
    s.query
  ];
  return (
    Draw.panel("Outer query", Draw.table({ cols: grades ? cols : ["name"], rows: outer }), { k: "outer" }) +
    Draw.panel("Inner query", Draw.table({ cols, rows: inner }), { k: "inner" }) +
    Draw.panel(
      "Result",
      Draw.table({
        cols: s.query === "each" ? ["student", "course"] : grades ? ["student", "grade"] : ["name"],
        rows: s.out.map((r) => ({ k: r.join(), cells: r })),
        empty: "no rows",
      }),
      { k: "result" }
    ) +
    Draw.panel(
      "",
      Draw.facts([
        [title, { t: s.value ?? "\u2013", tone: s.used.length ? "active" : "" }],
        ["Times the inner query ran", s.runs],
      ]),
      { k: "facts", w: 2000 }
    )
  );
};
