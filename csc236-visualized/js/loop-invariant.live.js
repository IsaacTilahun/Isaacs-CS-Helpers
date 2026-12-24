/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
LoopInvariant.live = {
  picks: ["loop"],
  box: { label: "Number", value: "5", next: () => String(Live.int(-9, 20)) },
  buttons: [
    { t: "Add to the list", then: "new", do: (raw, { x }) => ({ ...raw, list: `${raw.list} ${x}` }) },
  ],
  tail: 0,
  hits: [
    {
      on: /^a(\d+)$/,
      says: "Remove",
      then: "start",
      do: (raw, { m }) =>
        Live.words(raw.list).length > 1
          ? { ...raw, list: Live.without(Live.words(raw.list), m[1]).join(" ") }
          : "Leave at least one number.",
    },
  ],
  tip: "Click a number to remove it.",
};
