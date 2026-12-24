/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
CountingInversions.live = {
  box: { label: "Number", value: "2", next: () => String(Live.int(1, 20)) },
  buttons: [
    { t: "Add", then: "start", do: (raw, { x }) => ({ ...raw, list: `${raw.list} ${x}` }) },
    {
      t: "Shuffle",
      then: "start",
      do: (raw) => ({ ...raw, list: Live.shuffle(Live.words(raw.list)).join(" ") }),
    },
    {
      t: "Reverse",
      then: "start",
      do: (raw) => ({ ...raw, list: Live.words(raw.list).reverse().join(" ") }),
    },
  ],
  hits: [
    {
      on: /^a(\d+)$/,
      says: "Swap with the next number",
      then: "start",
      do: (raw, { m }) => {
        const l = Live.words(raw.list);
        const i = Math.min(+m[1], l.length - 2);
        return { ...raw, list: Live.swap(l, i, i + 1).join(" ") };
      },
    },
  ],
  tip: "Click a number to swap it with the one after it. That changes the count by exactly one, unless the two are equal.",
};
