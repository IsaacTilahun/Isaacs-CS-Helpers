/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
MaxFlow.live = (() => {
  const text = (edges) => edges.map((e) => `${e.u} ${e.v} ${e.cap}`).join("\n");
  return {
    box: { label: "Capacity of a new edge", value: "4", size: 3 },
    buttons: [
      {
        t: "Random capacities",
        then: "end",
        do: (raw, { s }) => ({ ...raw, edges: text(s.edges.map((e) => ({ ...e, cap: Live.int(1, 9) }))) }),
      },
    ],
    link: {
      on: /^a([a-z])$/,
      then: "end",
      do: (raw, { a, b, s, x }) => {
        const has = s.edges.some((e) => e.u === a[1] && e.v === b[1]);
        return {
          ...raw,
          edges: text(
            has
              ? s.edges.filter((e) => e.u !== a[1] || e.v !== b[1])
              : [...s.edges, { u: a[1], v: b[1], cap: x }]
          ),
        };
      },
    },
    hits: [
      {
        on: /^f(\d+)$/,
        says: "Widen this edge by 1",
        then: "end",
        do: (raw, { m, s }) => ({
          ...raw,
          edges: text(s.edges.map((e, i) => (i === +m[1] ? { ...e, cap: e.cap + 1 } : e))),
        }),
      },
    ],
    tip: "Click an edge on the left to widen it by 1. Drag between two vertices to add an edge, or to remove the one there.",
  };
})();
