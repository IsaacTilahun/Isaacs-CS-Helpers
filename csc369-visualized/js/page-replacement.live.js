/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
PageReplacement.live = (() => {
  const add = (raw, p) => ({ ...raw, refs: `${raw.refs} ${p}`.trim() });
  return {
    picks: ["policy"],
    slides: [{ field: "frames", label: "Frames", min: 2, max: 10 }],
    buttons: [
      { t: "Random page", then: "new", do: (raw) => add(raw, Live.int(0, 7)) },
      { t: "Clear", then: "first", do: (raw) => ({ ...raw, refs: "" }) },
    ],
    hits: [
      { on: /^pad(\d+)$/, says: "Request this page", then: "new", do: (raw, { m }) => add(raw, m[1]) },
      {
        on: /^(fifo|lru|clock|arc|opt)$/,
        says: "Switch policy",
        then: "start",
        do: (raw, { m }) => ({ ...raw, policy: m[1] }),
      },
      {
        on: /^r(\d+)$/,
        says: "Take this request back",
        then: "end",
        do: (raw, { m }) => ({ ...raw, refs: Live.without(Live.words(raw.refs), m[1]).join(" ") }),
      },
    ],
    tip: "Click a page to request it now. Click a request in the chart to take it back.",
  };
})();
