/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Pca.live = (() => {
  const r = (v) => Live.clamp(Math.round(v * 10) / 10, 0, 10);
  const at = ([x, y]) => [r((x - 10) / 40), r((410 - y) / 40)]; // the scale in pca.view.js
  return {
    picks: [
      { field: "set", fix: (raw) => ({ ...raw, pts: undefined }) },
      { field: "centre", then: "end" },
    ],
    drags: [
      {
        on: /^[pm](\d+)$/,
        says: "Move this point",
        then: "end",
        do: (raw, c) => ({ ...raw, pts: c.s.pts.map((p, i) => (i === +c.m[1] ? at(c.at) : p)) }),
      },
    ],
    area: { do: (raw, c) => ({ ...raw, pts: [...c.s.pts, at(c.at)] }) },
    tip: "Drag a point and the line turns to follow. Click an empty place to add one.",
  };
})();
