/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
LogisticRegression.guess = (s, n) => {
  if (n.taken === 1 && s.taken === 0 && Math.abs(n.w) > 0.02)
    return {
      ask: "w decides which way the curve leans. Which way should w go from 0?",
      options: ["Up", "Down"],
      right: n.w > 0 ? "Up" : "Down",
      why: n.w > 0 ? "More hours go with passing." : "More hours go with failing.",
    };
  if (n.asked !== null && s.asked === null) {
    const chance = LogisticRegression.squash(n.w * n.asked + n.b);
    if (Math.abs(chance - 0.5) < 0.04) return null;
    return {
      ask: `Somebody studied ${n.asked} hours. What does the curve say?`,
      options: ["Pass", "Fail"],
      right: chance > 0.5 ? "Pass" : "Fail",
    };
  }
  return null;
};
LogisticRegression.random = () => {
  const border = Live.int(3, 7);
  const rows = Live.distinct(5, 0, 10).map(
    (x) => `${x} ${x > border === Math.random() < 0.9 ? "yes" : "no"}`
  );
  return { ask: String(Live.int(0, 10)), points: rows.join("\n") };
};
