/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
RelationalAlgebra.live = (() => {
  const base = Object.values(RelationalAlgebra.TABLES).flatMap((t) => t.rows.map((r) => r.join("|")));
  return {
    picks: ["query"],
    types: [{ field: "own", size: 26, then: "start" }],
    slides: [
      {
        field: "min",
        label: "Pass mark",
        min: 50,
        max: 100,
        step: 5,
        then: "stay",
        when: (raw) => /best|late/.test(raw.query),
      },
    ],
    buttons: [
      {
        t: "Put all rows back",
        then: "stay",
        when: (raw) => !!raw.gone,
        do: (raw) => ({ ...raw, gone: "" }),
      },
    ],
    hits: [
      {
        on: /^(.+\|.+)$/,
        only: "tr",
        says: "Delete this row",
        then: "stay",
        when: (raw, m) => base.includes(m[1]),
        do: (raw, { m }) => ({ ...raw, gone: `${raw.gone} ${m[1]}`.trim() }),
      },
    ],
    tip: "Pick Your own query and type one. Click a row of Student or Took to delete it and see what changes.",
  };
})();
