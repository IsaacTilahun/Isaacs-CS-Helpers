/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
RaceCondition.guess = (s, n) => {
  if (n.count !== s.count)
    return {
      ask: `Thread ${n.now} stores its register. What will count be?`,
      options: Live.choices(n.count, [0, 1, 2, 3], 3),
      right: n.count,
    };
  if (n.waiting && !s.waiting)
    return {
      ask: `Thread ${n.now} wants the lock next. Can it go on?`,
      options: ["Yes", "No, it has to wait"],
      right: "No, it has to wait",
    };
  if (n.end && !s.end)
    return {
      ask: "Both threads are done. Did both updates count?",
      options: ["Yes", "No, one was lost"],
      right: n.count === 2 ? "Yes" : "No, one was lost",
    };
  return null;
};
RaceCondition.random = () => ({
  order: Live.shuffle("AAABBB".split("")).join(""),
  lock: Live.one(["no", "no", "yes"]),
});
