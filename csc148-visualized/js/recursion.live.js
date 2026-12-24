/* What you can press, click and drag in this topic. Options: kit/player.js. */
Recursion.live = {
  picks: [{ field: "fn", fix: (r) => (r.fn === "fib" ? { ...r, n: String(Math.min(6, r.n)) } : r) }],
  slides: [{ field: "n", label: "n", min: 0, max: 8, then: "start", do: (raw, v) => ({ ...raw, n: String(raw.fn === "fib" ? Math.min(6, v) : v) }) }],
  hits: [{ on: /^n(\d+)$/, says: "Go to this call", go: (steps, { m }) => Math.max(0, steps.findIndex((s) => s.state.nodes.some((n) => n.id === +m[1]))) }],
  tip: "Click a call in the tree to jump to the moment it starts.",
};
