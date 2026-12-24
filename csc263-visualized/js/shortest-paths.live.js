/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
ShortestPaths.live = (() => {
  const { text } = WeightedGraph;
  const without = (edges, id) => edges.filter((edge) => edge.id !== id);
  return {
    box: { label: "Length of a new road", value: "3", size: 3 },
    buttons: [
      {
        t: "Random lengths",
        then: "start",
        do: (raw, { s }) => ({
          ...raw,
          edges: text(s.edges.map((edge) => ({ ...edge, w: Live.int(1, 12) }))),
        }),
      },
    ],
    link: {
      on: /^([A-Z])$/,
      only: "g",
      then: "end",
      do: (raw, { a, b, s, x }) => {
        const [u, v] = [a[1], b[1]].sort();
        return /^\d{1,3}$/.test(x)
          ? { ...raw, edges: text([...without(s.edges, u + v), { u, v, w: +x }]) }
          : "The length must be a whole number up to 999.";
      },
    },
    hits: [
      {
        on: /^([A-Z])$/,
        only: "g",
        says: "Start here",
        then: "start",
        do: (raw, { m }) => ({ ...raw, start: m[1] }),
      },
      {
        on: /^([A-Z][A-Z])$/,
        only: "g",
        says: "Remove this road",
        then: "end",
        do: (raw, { m, s }) => ({ ...raw, edges: text(without(s.edges, m[1])) }),
      },
    ],
    tip: "Click a vertex to start there. Drag between two to add a road of that length. Click a road to remove it.",
  };
})();
