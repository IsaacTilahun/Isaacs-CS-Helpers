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
  buttons: [
    { t: "Run it", then: "start", do: (raw) => ({ ...raw }) },
    { t: "Put all rows back", then: "end", when: (raw) => !!raw.gone, do: (raw) => ({ ...raw, gone: "" }) },
  ],
  hits: [
    {
      on: /^r(\d+)$/,
      only: "tr",
      says: "Delete this row",
      then: "stay",
      do: (raw, { m }) => ({ ...raw, gone: `${raw.gone} ${m[1]}`.trim() }),
    },
  ],
  tip: "Click a row to delete it. Slide a limit and watch rows and groups drop out.",
};
