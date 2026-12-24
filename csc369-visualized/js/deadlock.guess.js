/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Deadlock.guess = (s, n) => {
  if (n.cycle && !s.cycle)
    return {
      ask: "Every thread is waiting. Can any of them ever go on?",
      options: ["Yes", "No, it is a deadlock"],
      right: "No, it is a deadlock",
    };
  if (n.now && n.lock && (n.now !== s.now || n.lock !== s.lock)) {
    const owner = s.holder[n.lock];
    const got = n.holder[n.lock] === n.now;
    if (!got && !owner) return null;
    return {
      ask: `${n.now} wants lock ${n.lock} next. Does it get it?`,
      options: ["Yes", "No, it waits"],
      right: got ? "Yes" : "No, it waits",
    };
  }
  return null;
};
Deadlock.random = () => ({
  plan: Live.one([
    "T1: A B\nT2: B A",
    "T1: A B\nT2: A B",
    "T1: A B\nT2: B C\nT3: C A",
    "T1: A C\nT2: B C\nT3: A B",
  ]),
});
