/* The query with its author marked piece by piece, the table, and what comes out. */
SqlFromPython.view = (s) => {
  const rowsOf = (list, toneOf) =>
    list.map((cells, i) => ({ k: `${toneOf ? "took" : "out"}${cells[0]}`, tone: toneOf?.(i) || "", cells }));
  const typed = (t) => (t === "" ? "(nothing)" : t);
  const result = s.keep && s.rows.filter((_, i) => s.keep[i]);
  return (
    Draw.panel("Typed into the page", Draw.chips([{ k: "typed", t: typed(s.text), tone: "b" }]), {
      k: "typed",
      w: 2000,
    }) +
    (s.query
      ? Draw.panel(
          "The query",
          Draw.chips(s.query.map((p, i) => ({ k: "q" + i, t: typed(p.t), tone: p.tone }))),
          { k: "query", w: 2000 }
        )
      : "") +
    (s.apart !== null
      ? Draw.panel("Sent beside it", Draw.chips([{ k: "apart", t: typed(s.apart), tone: "b" }]), {
          k: "apart",
          w: 2000,
        })
      : "") +
    Draw.panel(
      "Took",
      Draw.table({
        cols: ["student", "grade"],
        rows: s.gone ? [] : rowsOf(s.rows, (i) => (s.keep?.[i] ? "done" : "")),
        empty: "this table no longer exists",
      }),
      { k: "took" }
    ) +
    (result
      ? Draw.panel(
          "What the page shows",
          Draw.table({ cols: ["student", "grade"], rows: rowsOf(result), empty: "no rows" }),
          { k: "out" }
        )
      : "")
  );
};
