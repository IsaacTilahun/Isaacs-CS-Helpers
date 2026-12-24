/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Induction.live = {
  picks: [
    {
      field: "n",
      label: "n",
      names: { 1: "1", 2: "2", 3: "3" },
      fix: (r) => ({ ...r, row: String(Math.min(r.row, 2 ** r.n)), col: String(Math.min(r.col, 2 ** r.n)) }),
    },
    "base",
  ],
  hits: [
    {
      on: /^(\d+)-(\d+)$/,
      says: "Remove this square",
      then: "start",
      do: (raw, { m }) => ({ ...raw, row: String(+m[1] + 1), col: String(+m[2] + 1) }),
    },
  ],
  tip: "Click any square to make it the missing one.",
};
