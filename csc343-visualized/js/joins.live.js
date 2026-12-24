/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Joins.live = (() => {
  const KEYS = [1, 2, 3, 4, null];
  const next = (k) => KEYS[(KEYS.indexOf(k) + 1) % KEYS.length];
  const show = (k) => k ?? "NULL";
  const turn = (list, i) => list.map((r, j) => (j === +i ? { ...r, key: next(r.key) } : r));
  return {
    picks: [{ field: "type", then: "end" }],
    buttons: [{ t: "Compare row by row", then: "start", do: (raw) => ({ ...raw }) }],
    hits: [
      {
        on: /^l(\d+)$/,
        only: "tr",
        says: "Change this key",
        then: "end",
        do: (raw, { m, s }) => ({
          ...raw,
          left: turn(s.left, m[1])
            .map((r) => `${r.label} ${show(r.key)}`)
            .join("\n"),
        }),
      },
      {
        on: /^r(\d+)$/,
        only: "tr",
        says: "Change this key",
        then: "end",
        do: (raw, { m, s }) => ({
          ...raw,
          right: turn(s.right, m[1])
            .map((r) => `${show(r.key)} ${r.label}`)
            .join("\n"),
        }),
      },
    ],
    tip: "Click a row of either table to change its key. The result follows.",
  };
})();
