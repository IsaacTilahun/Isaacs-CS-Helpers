/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
SubsetConstruction.live = (() => {
  const mine = (raw) => raw.nfa === "own";
  const flip = (raw, u, v) => ({
    ...raw,
    arrows: Live.toggle(Live.words(raw.arrows), `${u}>${v}:${raw.sym || "a"}`).join(" "),
  });
  const count = (raw) => +(raw.count || 3);
  const drop = (raw) => {
    const q = count(raw) - 1;
    return q
      ? {
          ...raw,
          count: String(q),
          arrows: Live.words(raw.arrows)
            .filter((x) => !x.slice(0, 3).includes(q))
            .join(" "),
          accept: (raw.accept || "").replace(String(q), ""),
        }
      : "Leave at least one state.";
  };
  return {
    picks: [
      {
        field: "nfa",
        fix: (r) => (mine(r) && !r.arrows ? { ...r, arrows: "0>0:a 0>0:b 0>1:a 1>2:b", accept: "2" } : r),
      },
      { field: "sym", then: "stay" },
    ],
    buttons: [
      {
        t: "Add a state",
        when: mine,
        then: "end",
        do: (raw) => (mine(raw) ? { ...raw, count: String(count(raw) + 1) } : null),
      },
      { t: "Remove the last state", when: mine, then: "end", do: (raw) => (mine(raw) ? drop(raw) : null) },
      ...[0, 1, 2, 3, 4, 5].map((q) => ({
        t: `Loop on ${q}`,
        when: (raw) => mine(raw) && q < count(raw),
        then: "end",
        do: (raw) => (mine(raw) ? flip(raw, q, q) : null),
      })),
    ],
    link: { on: /^nq(\d)$/, when: mine, then: "end", do: (raw, { a, b }) => flip(raw, a[1], b[1]) },
    hits: [
      {
        on: /^nq(\d)$/,
        says: "Accept here or not",
        when: mine,
        then: "end",
        do: (raw, { m }) => ({
          ...raw,
          accept: Live.toggle([...(raw.accept || "")], m[1])
            .sort()
            .join(""),
        }),
      },
    ],
    tip: "In your own NFA, drag from one state to another to add or remove an arrow. Click a state to make it accept.",
  };
})();
