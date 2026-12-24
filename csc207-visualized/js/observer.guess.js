/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Observer.guess = (s, n) => {
  if (s.changed && n.message?.to && !s.told.length) {
    const right = Draw.and(s.list);
    return {
      ask: "Who will be told about this bid?",
      options: Live.choices(right, [Draw.and(s.names), s.list[0], "Nobody"]),
      right,
    };
  }
  const count = n.list.length;
  if (s.message?.from && count !== s.list.length)
    return {
      ask: "How many observers will be in the list after this?",
      options: [count - 1, count, count + 1].filter((v) => v >= 0),
      right: count,
    };
  return null;
};
