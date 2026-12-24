/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
IntervalScheduling.live = (() => {
  const text = (list) => list.map((a) => `${a.s}-${a.f}`).join(" ");
  const inOrder = (s) => s.acts.slice().sort((a, b) => a.id - b.id);
  return {
    picks: ["rule"],
    box: {
      label: "Activity",
      value: "2-5",
      size: 4,
      next: () => {
        const s = Live.int(0, 15);
        return `${s}-${s + Live.int(1, 5)}`;
      },
    },
    buttons: [{ t: "Add", then: "end", do: (raw, { x }) => ({ ...raw, list: `${raw.list} ${x}` }) }],
    drags: [
      {
        on: /^([A-Z])$/,
        only: "g",
        says: "Move this activity",
        nudge: 48,
        then: "end",
        do: (raw, { m, at: [x], s, mem }) => {
          mem.id ??= s.acts.find((a) => a.name === m[1])?.id; // the letters change as the order does
          const U = IntervalScheduling.scale(s.acts);
          const last = Math.max(20, ...s.acts.map((a) => a.f));
          return {
            ...raw,
            list: text(
              inOrder(s).map((a) => {
                if (a.id !== mem.id) return a;
                const len = a.f - a.s;
                const from = Live.clamp(Math.round((x - 34) / U - len / 2), 0, last - len);
                return { s: from, f: from + len };
              })
            ),
          };
        },
      },
    ],
    hits: [
      {
        on: /^([A-Z])$/,
        only: "g",
        says: "Remove this activity",
        then: "end",
        do: (raw, { m, s }) =>
          s.acts.length < 2
            ? "Leave at least one activity."
            : { ...raw, list: text(inOrder(s).filter((a) => a.name !== m[1])) },
      },
    ],
    tip: "Drag a bar to another time. Click a bar to remove it.",
  };
})();
