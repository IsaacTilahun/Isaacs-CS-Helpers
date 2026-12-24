/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
RecursionTree.guess = (s, n) => {
  if (n.phase === "expand" && s.phase === "expand") {
    const level = n.levels[s.shown];
    return {
      ask: `The next row has ${level.count} problems, and each costs ${level.each}. How much is the whole row?`,
      options: Live.choices(
        level.total,
        [level.total * 2, level.total / 2, level.each, level.count].filter((v) => v % 1 === 0)
      ),
      right: level.total,
    };
  }
  if (s.phase === "ratio" && n.verdict)
    return {
      ask: "So which rows matter most for the total?",
      options: ["The top one", "All of them equally", "The bottom one"],
      right: s.a === s.b ** s.k ? "All of them equally" : s.a < s.b ** s.k ? "The top one" : "The bottom one",
    };
  return null;
};
RecursionTree.random = () => ({
  a: String(Live.int(1, 4)),
  b: "2",
  k: String(Live.int(0, 2)),
  n: String(Live.one([8, 16])),
});
