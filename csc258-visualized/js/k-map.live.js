/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
KMap.live = {
  picks: [
    {
      field: "n",
      fix: (r) => ({
        ...r,
        ones:
          Live.words(r.ones)
            .filter((v) => +v < 2 ** r.n)
            .join(" ") || "0",
      }),
    },
  ],
  buttons: [
    {
      t: "Random map",
      then: "end",
      do: (raw) => ({
        ...raw,
        ones: Live.distinct(Live.int(3, 2 ** raw.n - 2), 0, 2 ** raw.n - 1).join(" "),
      }),
    },
  ],
  hits: [
    {
      on: /^c(\d+)$/,
      says: "Flip this cell",
      then: "end",
      do: (raw, { m, s }) => {
        const ones = Live.toggle(s.ones, +m[1]);
        return ones.length ? { ...raw, ones: ones.join(" ") } : "At least one cell has to be 1.";
      },
    },
  ],
  tip: "Click a cell to flip it between 0 and 1. The formula follows.",
};
