/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
RecursiveSorting.live = {
  picks: ["algo"],
  box: { label: "Number", value: "6", next: () => String(Live.int(0, 99)) },
  buttons: [
    { t: "Add", then: "start", do: (raw, { x }) => ({ ...raw, list: `${raw.list} ${x}` }) },
    {
      t: "Shuffle",
      then: "start",
      do: (raw) => ({ ...raw, list: Live.shuffle(Live.words(raw.list)).join(" ") }),
    },
    {
      t: "Use a sorted list",
      then: "start",
      do: (raw) => ({
        ...raw,
        list: Live.words(raw.list)
          .sort((a, b) => a - b)
          .join(" "),
      }),
    },
  ],
  hits: [
    {
      on: /^0-(\d+)$/,
      says: "Remove",
      then: "start",
      do: (raw, { m }) =>
        Live.words(raw.list).length > 2
          ? { ...raw, list: Live.without(Live.words(raw.list), m[1]).join(" ") }
          : "Two numbers is the fewest worth sorting.",
    },
  ],
  tip: "Click a number in the top row to remove it.",
};
