/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
KMap.guess = (s, n) => {
  if (n.groups.length <= s.groups.length) return null;
  const size = n.now.cells.length;
  return {
    ask: `What is the largest circle that covers ${
      s.groups.length ? "a 1 that is still uncovered" : "ones here"
    }?`,
    options: ["1", "2", "4", "8"].filter((count) => +count <= 2 ** n.n),
    right: size,
  };
};
KMap.random = () => ({ n: "3", ones: Live.distinct(Live.int(3, 6), 0, 7).join(" ") });
