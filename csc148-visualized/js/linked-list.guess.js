/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
LinkedList.guess = (s, n, { next }) => {
  const valueOf = (id) => String(s.nodes.find((node) => node.id === id)?.v);
  if (s.fresh !== null && s.hot === null && n.hot === s.fresh)
    return {
      ask: `Two links must change. Which one goes first?`,
      options: [`From ${valueOf(s.fresh)}`, s.curr === null ? "From first" : `From ${valueOf(s.curr)}`],
      right: `From ${valueOf(s.fresh)}`,
    };
  if (s.op === "delete" && s.curr !== null && n.hot === s.curr) {
    const gone = s.nodes.find((node) => node.id === s.curr).next;
    const after = s.nodes.find((node) => node.id === gone)?.next ?? null;
    const right = after === null ? "Nothing" : valueOf(after);
    return {
      ask: `To remove ${valueOf(gone)}, where should ${valueOf(s.curr)} point?`,
      options: Live.choices(right, ["Nothing", valueOf(gone), ...s.nodes.map((node) => String(node.v))]),
      right,
    };
  }
  if (s.curr === null && n.curr !== null && s.index > 1)
    return {
      ask: `Position ${s.index} is what we want. Where can the walk start?`,
      options: ["At the first node", `Straight at position ${s.index}`],
      right: "At the first node",
    };
  return next.caption.startsWith("Follow") && s.index > 1 && s.op === "insert"
    ? {
        ask: `We need the node just before position ${s.index}. Is ${valueOf(s.curr)} the one?`,
        options: ["Yes", "No, one further"],
        right: "No, one further",
      }
    : null;
};
LinkedList.random = () => {
  const items = Live.distinct(Live.int(3, 5), 1, 40);
  const op = Live.one(["insert", "delete"]);
  return {
    items: items.join(" "),
    op,
    index: String(Live.int(0, items.length - 1)),
    item: op === "insert" ? String(Live.distinct(1, 41, 80)[0]) : "",
  };
};
