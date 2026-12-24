/* What you can press, click and drag in this topic. Options: kit/player.js. */
Reduction.live = {
  box: { label: "Clause", value: "-a b", size: 5 },
  buttons: [{ t: "Add", then: "start", do: (raw, { x }) => (x ? { ...raw, clauses: `${raw.clauses}\n${x}` } : "Write one to three letters, such as a -b c.") }],
  hits: [{ on: /^c(\d)$/, says: "Remove this clause", then: "start", do: (raw, { m }) => (Live.rows(raw.clauses).length < 2 ? "Leave at least one clause." : { ...raw, clauses: Live.without(Live.rows(raw.clauses), m[1]).join("\n") }) }],
  tip: "a -b c means a, or not b, or c. Click a clause to remove it.",
};
