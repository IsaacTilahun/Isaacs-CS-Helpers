/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Mst.live = (() => {
  const text = (list) => list.map((e) => `${e.u}-${e.v} ${e.w}`).join(", ");
  const drop = (list, id) => list.filter((e) => e.id !== id);
  return {
    picks: ["algo"],
    box: { label: "Weight of a new edge", value: "3", size: 3 },
    buttons: [
      {
        t: "Random weights",
        then: "end",
        do: (raw, { s }) => ({ ...raw, edges: text(s.order.map((e) => ({ ...e, w: Live.int(1, 20) }))) }),
      },
    ],
    link: {
      on: /^([A-Z])$/,
      only: "g",
      then: "end",
      do: (raw, { a, b, s, x }) => {
        const [u, v] = [a[1], b[1]].sort();
        return /^\d{1,3}$/.test(x)
          ? { ...raw, edges: text([...drop(s.order, u + v), { u, v, w: +x }]) }
          : "The weight must be a whole number up to 999.";
      },
    },
    hits: [
      {
        on: /^([A-Z][A-Z])$/,
        only: "g",
        says: "Remove this edge",
        then: "end",
        do: (raw, { m, s }) => ({ ...raw, edges: text(drop(s.order, m[1])) }),
      },
    ],
    tip: "Drag between two vertices to add an edge with that weight. Click an edge to remove it.",
  };
})();
