/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
KMeans.live = (() => {
  const r = (v) => Live.clamp(Math.round(v * 10) / 10, 0, 10);
  const text = (list) => list.map((p) => p.map(r).join(" ")).join("\n");
  const at = ([x, y]) => [r((x - 30) / 36), r((370 - y) / 36)]; // the scale in k-means.view.js
  const put = (list, i, p) => list.map((q, j) => (j === +i ? p : q));
  return {
    buttons: [
      {
        t: "Random centres",
        then: "start",
        do: (raw, { s }) => ({
          ...raw,
          centres: text(s.centres.map(() => [Live.int(0, 100) / 10, Live.int(0, 100) / 10])),
        }),
      },
      {
        t: "Add a centre",
        then: "start",
        do: (raw, { s }) =>
          s.centres.length > 7
            ? "Eight centres is the most, one for each shape."
            : { ...raw, centres: text([...s.centres, [Live.int(0, 100) / 10, Live.int(0, 100) / 10]]) },
      },
      {
        t: "Remove one",
        then: "start",
        do: (raw, { s }) =>
          s.centres.length < 2
            ? "Leave at least one centre."
            : { ...raw, centres: text(s.centres.slice(0, -1)) },
      },
    ],
    drags: [
      {
        on: /^cn?(\d)$/,
        says: "Move this centre",
        then: "first",
        play: true,
        do: (raw, c) => ({ ...raw, centres: text(put(c.s.centres, c.m[1], at(c.at))) }),
      },
      {
        on: /^p(\d+)$/,
        says: "Move this point",
        then: "end",
        do: (raw, c) => ({ ...raw, points: text(put(c.s.points, c.m[1], at(c.at))) }),
      },
    ],
    area: {
      panel: '[data-k="panel-plot"] svg',
      do: (raw, c) => ({ ...raw, points: text([...c.s.points, at(c.at)]) }),
    },
    tip: "Drag a centre or a point. Click an empty place to add a point.",
  };
})();
