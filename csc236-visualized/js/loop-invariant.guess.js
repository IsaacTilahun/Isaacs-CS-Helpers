/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
LoopInvariant.guess = (s, n) => {
  if (n.mid && !s.mid && s.loop === "sum")
    return {
      ask: `total changes next, but i does not. Is the claim true right after that?`,
      options: ["Yes", "No"],
      right: n.ok ? "Yes" : "No",
    };
  if (s.mid && !n.done)
    return {
      ask: `Now i moves to ${n.i}. Is the claim true then?`,
      options: ["Yes", "No"],
      right: n.ok ? "Yes" : "No",
    };
  return null;
};
LoopInvariant.random = () => {
  const loop = Live.one(["sum", "max", "min", "evens", "bug"]);
  const list = Live.distinct(4, 1, 20);
  return { list: (loop === "bug" ? list.map((v) => -v) : list).join(" "), loop };
};
