/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Subqueries.live = {
  picks: ["query"],
  buttons: [
    { t: "Put all rows back", then: "stay", when: (raw) => !!raw.gone, do: (raw) => ({ ...raw, gone: "" }) },
  ],
  hits: [
    {
      on: /^i(\d)$/,
      only: "tr",
      says: "Delete this row",
      then: "stay",
      do: (raw, { m, s }) =>
        s.inner.length < 2
          ? "Leave at least one row in Took."
          : { ...raw, gone: `${raw.gone || ""} ${s.ids[m[1]]}`.trim() },
    },
  ],
  tip: "Click a row of the inner table to delete it from Took.",
};
