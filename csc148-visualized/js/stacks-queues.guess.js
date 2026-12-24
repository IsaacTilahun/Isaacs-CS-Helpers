/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
StacksQueues.guess = (s, n) => {
  if (!n.took || s.took || s.stack.length < 2) return null;
  const letters = s.stack.map((item) => item.t);
  const isStack = s.i % 2 === 0;
  return {
    ask: `Now one is removed. What comes out of the ${isStack ? "stack" : "queue"}?`,
    options: Live.choices(isStack ? s.stack.at(-1).t : s.queue[0].t, letters),
    right: isStack ? s.stack.at(-1).t : s.queue[0].t,
  };
};
StacksQueues.random = () => {
  const letters = "ABCDEF".slice(0, Live.int(3, 6)).split("");
  const extra = Live.int(1, letters.length - 2);
  return { ops: [...letters, ..."-".repeat(extra)].join(" ") };
};
