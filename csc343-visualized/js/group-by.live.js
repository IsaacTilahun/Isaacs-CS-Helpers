/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
GroupBy.live = {
  picks: [{ field: "by", then: "end" }],
  slides: [
    {
      field: "min",
      label: "WHERE grade \u2265",
      min: 0,
      max: 100,
      step: 5,
      blank: 0,
      show: (v) => (v ? String(v) : "off"),
    },
    {
      field: "count",
      label: "HAVING count \u2265",
      min: 0,
      max: 4,
      blank: 0,
      show: (v) => (v ? String(v) : "off"),
    },
  ],
  box: { label: "Row", value: "Eli 369 74", size: 8 },
  buttons: [
    {
      t: "Add row",
      then: "end",
      do: (raw, { x }) => (x ? { ...raw, table: `${raw.table}\n${x}` } : "Type a row, like Eli 369 74."),
    },
    { t: "Run it", then: "start", do: (raw) => ({ ...raw }) },
  ],
  hits: [
    {
      on: /^r(\d+)$/,
      only: "tr",
      says: "Delete this row",
      then: "stay",
      do: (raw, { m }) => ({ ...raw, table: Live.without(Live.rows(raw.table), m[1]).join("\n") }),
    },
  ],
  tip: "Add your own rows, or click a row to delete it. Slide a limit and watch rows and groups drop out.",
};
