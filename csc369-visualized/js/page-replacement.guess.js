/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
PageReplacement.guess = (s, n) => {
  if (n.now === s.now || n.now < 0) return null;
  const page = n.refs[n.now];
  const has =
    s.policy === "arc" ? [...s.lists.t1, ...s.lists.t2] : s.frames.filter(Boolean).map((frame) => frame.page);
  const isFull = has.length === s.size;
  const result = n.results.at(-1);
  if (result === "hit" || !isFull || s.policy === "arc" || s.policy === "clock")
    return {
      ask: `Page ${page} is requested next. Is it in memory?`,
      options: ["Hit", "Fault"],
      right: result === "hit" ? "Hit" : "Fault",
    };
  const victim = s.frames[n.victim].page;
  const options = has.sort((a, b) => a - b);
  return {
    ask: `${
      PageReplacement.POLICIES[s.policy]
    }: page ${page} is a fault, and memory is full. Which page goes?`,
    options,
    right: victim,
    parts: Object.fromEntries(s.frames.map((frame, slot) => [frame.page, `f${slot}`])),
  };
};
PageReplacement.random = () => ({
  refs: Array.from({ length: 10 }, () => Live.int(1, 5)).join(" "),
  frames: "3",
  policy: Live.one(["fifo", "lru", "opt"]),
});
