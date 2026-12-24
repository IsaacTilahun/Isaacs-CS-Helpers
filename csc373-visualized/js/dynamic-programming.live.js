/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
DynamicProgramming.live = {
  picks: ["problem"],
  types: [
    { field: "from", size: 5 },
    { field: "to", label: "To", size: 5 },
  ],
  slides: [{ field: "capacity", label: "Capacity", min: 1, max: 20 }],
  buttons: [{ t: "Fill the table", then: "start", do: (raw) => ({ ...raw }) }],
  hits: [
    {
      on: /^(\d+),(\d+)$/,
      says: "Go to the step that fills this cell",
      go: (steps, { m }) =>
        Math.max(
          0,
          steps.findIndex((s) => (s.state.table[m[1]]?.[m[2]] ?? null) !== null)
        ),
    },
  ],
  tip: "Click a cell to see how it was worked out.",
};
