/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
RecursiveSorting.guess = (s, n) => {
  const values = (id) => s.parts.find((part) => part.id === id).items.map((item) => item.v);
  if (s.filling && n.filling) {
    const front = s.now
      .flatMap((id) => s.parts[id].items)
      .filter((item) => s.filling.fronts.includes(item.id));
    return front.length < 2 || front[0].v === front[1].v || s.filling.out.length > 2
      ? null
      : {
          ask: "Which of the two front items is taken next?",
          options: front.map((item) => item.v),
          right: n.filling.out[s.filling.out.length].v,
        };
  }
  if (s.merging !== null && n.merging === null && !s.filling) {
    const [left, right] = s.now.map(values);
    const last = Math.max(left.at(-1), right.at(-1));
    return left[0] === right[0]
      ? null
      : {
          ask: left.length + right.length > 2 ? "Which item comes out last?" : "Which item comes out first?",
          options: left.length + right.length > 2 ? [left.at(-1), right.at(-1)] : [left[0], right[0]],
          right: left.length + right.length > 2 ? last : Math.min(left[0], right[0]),
        };
  }
  if (s.algo === "quick" && s.pivot !== null && n.compares > s.compares) {
    const items = values(s.now[0]);
    const smaller = items.slice(1).filter((v) => v < items[0]).length;
    return {
      ask: `How many items go to the left of the pivot ${items[0]}?`,
      options: Live.choices(
        smaller,
        [smaller + 1, smaller - 1, items.length - 1].filter((v) => v >= 0)
      ),
      right: smaller,
    };
  }
  return null;
};
RecursiveSorting.random = () => ({
  list: Live.distinct(Live.int(5, 8), 1, 20).join(" "),
  algo: Live.one(["merge", "quick"]),
});
