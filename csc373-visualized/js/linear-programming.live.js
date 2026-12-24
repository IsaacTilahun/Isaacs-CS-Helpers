/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
LinearProgramming.live = (() => {
  const goal = (i) => ({
    field: "goal",
    label: i ? "y in the goal" : "x in the goal",
    min: 0,
    max: 20,
    get: (raw) => +Live.words(raw.goal)[i],
    do: (raw, v) => ({
      ...raw,
      goal: Live.words(raw.goal)
        .map((g, j) => (j === i ? v : g))
        .join(" "),
    }),
  });
  return {
    slides: [goal(0), goal(1)],
    box: { label: "Limit", value: "1 1 7", size: 5 },
    buttons: [
      {
        t: "Add",
        then: "end",
        do: (raw, { x }) =>
          x
            ? { ...raw, rules: `${raw.rules}\n${x}`.trim() }
            : "Write a limit as three numbers. 1 1 7 means x + y \u2264 7.",
      },
    ],
    hits: [
      {
        on: /^l(\d+)$/,
        only: "tr",
        says: "Remove this limit",
        then: "end",
        do: (raw, { m }) => ({ ...raw, rules: Live.without(Live.rows(raw.rules), m[1]).join("\n") }),
      },
    ],
    tip: "Type a limit as three numbers: 1 1 7 means x + y \u2264 7. Click a limit in the list to remove it.",
  };
})();
