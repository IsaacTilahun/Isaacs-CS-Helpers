/* What you can press, click and drag in this topic. Options: kit/player.js. */
RecursionTree.live = (() => {
  const levels = (raw) => Math.max(1, Math.round(Math.log(raw.n) / Math.log(raw.b)));
  const size = (b, l) => { while (b ** l > 256) l--; return String(b ** l); };
  return {
    slides: [
      { field: "a", label: "a", min: 1, max: 9 },
      { field: "b", label: "b", min: 2, max: 4, do: (raw, v) => ({ ...raw, b: String(v), n: size(v, levels(raw)) }) },
      { field: "k", label: "k", min: 0, max: 3 },
      { field: "n", label: "n", min: 1, max: 5, get: levels, do: (raw, v) => ({ ...raw, n: size(+raw.b, v) }), show: (l, raw) => raw.n },
    ],
    tip: "T(n) = aT(n/b) + n to the power k. Slide until the verdict changes.",
  };
})();
