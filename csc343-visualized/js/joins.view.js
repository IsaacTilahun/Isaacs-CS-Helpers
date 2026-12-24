/* The two tables side by side, and the result building underneath. */
Joins.view = (s) => {
  const show = (v) => (v === null ? "NULL" : v);
  const verdictTone = { match: "active", no: "active", unknown: "active", pad: "active", drop: "error" }[
    s.verdict
  ];
  const verdictText =
    { match: "true", no: "false", unknown: "unknown", pad: "kept, with NULLs", drop: "dropped" }[s.verdict] ||
    "\u2013";
  // The left table is checked row by row. Only then are unmatched rows on the right looked for.
  const isOver =
    s.i === null && s.j === null && s.verdict === null && (s.out.length > 0 || s.matchedLeft.some(Boolean));
  const isCheckingRight = s.i === null && s.j !== null;
  const isPassed = (isLeft, index) => {
    if (isOver) return true;
    if (isLeft) return isCheckingRight || (s.i !== null && index < s.i);
    return isCheckingRight && index < s.j;
  };
  const finished = (matched, isLeft, index) => Draw.tone({ done: matched, error: isPassed(isLeft, index) });
  const left = s.left.map((r, i) => ({
    k: "l" + i,
    tone: i === s.i ? verdictTone : finished(s.matchedLeft[i], true, i),
    cells: [r.label, show(r.key)],
  }));
  const right = s.right.map((r, j) => ({
    k: "r" + j,
    tone: j === s.j ? verdictTone : finished(s.matchedRight[j], false, j),
    cells: [show(r.key), r.label],
  }));
  const l = s.i === null ? null : s.left[s.i];
  const r = s.j === null ? null : s.right[s.j];
  const out = s.out.map((o, i) => ({
    k: "o" + i,
    tone: i === s.fresh ? "active" : "",
    cells: [show(o.title), show(o.lkey), show(o.rkey), show(o.name)],
  }));
  return (
    Draw.panel("book", Draw.table({ cols: ["title", "author_id"], rows: left, empty: "no rows" }), {
      k: "left",
    }) +
    Draw.panel("author", Draw.table({ cols: ["author_id", "name"], rows: right, empty: "no rows" }), {
      k: "right",
    }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Comparing", l && r ? `${show(l.key)} = ${show(r.key)}` : "\u2013"],
        ["Outcome", { t: verdictText, tone: Draw.tone({ error: s.verdict === "drop", active: s.verdict }) }],
      ]),
      { k: "verdict" }
    ) +
    `<div class="row" data-k="result">` +
    Draw.panel(
      "Result",
      Draw.table({
        cols: [
          "title",
          "book.\u200bauthor_id",
          "author.\u200bauthor_id",
          "name",
        ] /* may break after the dot */,
        rows: out,
        empty: "No rows yet",
      }),
      { k: "out", note: `${s.out.length} row${s.out.length === 1 ? "" : "s"}` }
    ) +
    `</div>`
  );
};
