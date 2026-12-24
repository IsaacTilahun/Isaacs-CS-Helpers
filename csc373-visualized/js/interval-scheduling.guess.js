/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
IntervalScheduling.guess = (s, n) => {
  if (!n.now || n.now === s.now) return null;
  const act = n.acts.find((a) => a.name === n.now);
  return {
    ask: `Next is ${n.now}, from ${act.s} to ${act.f}. Take it?`,
    options: ["Take it", "Skip it"],
    right: act.st === "in" ? "Take it" : "Skip it",
  };
};
IntervalScheduling.random = () => ({
  list: Array.from({ length: 6 }, () => {
    const start = Live.int(0, 10);
    return `${start}-${start + Live.int(1, 5)}`;
  }).join(" "),
  rule: Live.one(["finish", "start", "short"]),
});
