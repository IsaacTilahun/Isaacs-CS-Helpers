/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
RecursionTree.live = (() => {
  const levels = (raw) => Math.max(1, Math.round(Math.log(raw.n) / Math.log(raw.b)));
  const size = (b, l) => {
    while (b ** l > 4096) l--;
    return String(b ** l);
  };
  return {
    slides: [
      { field: "a", label: "a", min: 1, max: 16 },
      {
        field: "b",
        label: "b",
        min: 2,
        max: 10,
        do: (raw, v) => ({ ...raw, b: String(v), n: size(v, levels(raw)) }),
      },
      { field: "k", label: "k", min: 0, max: 3 },
      {
        field: "n",
        label: "n",
        min: 1,
        max: 12,
        get: levels,
        do: (raw, v) => ({ ...raw, n: size(+raw.b, v) }),
        show: (l, raw) => raw.n,
      },
    ],
    tip: "T(n) = aT(n/b) + n to the power k. Slide until the verdict changes.",
  };
})();
