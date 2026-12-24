/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
DecisionTree.live = (() => {
  const r = (v) => Live.clamp(Math.round(v * 10) / 10, 0, 10);
  const text = (pts) => pts.map((p) => p.join(" ")).join(";");
  return {
    picks: [
      { field: "set", fix: (raw) => ({ ...raw, points: "" }) },
      { field: "shape", then: "stay" },
    ],
    slides: [{ field: "depth", label: "Depth", min: 1, max: 3 }],
    area: {
      do: (raw, { at: [x, y], end }) =>
        x < 28 || y > 322
          ? null
          : {
              ...raw,
              points: text([...end.points, [r((x - 28) / 31.4), r((322 - y) / 31.4), +(raw.shape || 0)]]),
            },
    }, // the scale in decision-tree.view.js
    hits: [
      {
        on: /^p(\d+)$/,
        says: "Remove this point",
        then: "end",
        do: (raw, { m, end }) =>
          end.points.length > 2
            ? { ...raw, points: text(Live.without(end.points, m[1])) }
            : "Leave at least two points.",
      },
    ],
    tip: "Click the plot to add a point. Click a point to remove it. The tree is rebuilt each time.",
  };
})();
