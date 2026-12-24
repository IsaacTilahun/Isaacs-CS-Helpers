/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Overfitting.live = {
  slides: [{ field: "n", label: "Training points", min: 10, max: 40 }],
  buttons: [
    { t: "New random points", then: "end", do: (raw) => ({ ...raw, seed: String(Live.int(1, 99)) }) },
  ],
  area: {
    then: "stay",
    do: (raw, { at: [x, y] }) => {
      // the scale in overfitting.view.js
      const across = Live.clamp(((x - 10) / 410) * 2 - 1, -1, 1).toFixed(2);
      const up = Live.clamp((150 - y) / 84, -1.7, 1.7).toFixed(2);
      return { ...raw, extra: `${raw.extra ?? ""}\n${+across} ${+up}`.trim() };
    },
  },
  hits: [
    {
      on: /^own(\d+)$/,
      says: "Remove this point",
      then: "stay",
      do: (raw, { m }) => ({ ...raw, extra: Live.without(Live.rows(raw.extra), m[1]).join("\n") }),
    },
  ],
  tip: "Click the plot to add a point somewhere silly, then see which curves chase after it. Click your point to remove it.",
};
