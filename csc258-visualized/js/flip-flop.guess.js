/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
FlipFlop.guess = (s, n) => {
  if (!n.hot.length || (n.v.clock === s.v.clock && n.v.D === s.v.D)) return null;
  const what =
    n.v.clock !== s.v.clock
      ? `The clock ${n.v.clock ? "rises" : "falls"} next, and D is ${s.v.D}`
      : `D becomes ${n.v.D} next, while the clock is ${s.v.clock ? "high" : "low"}`;
  const latch = n.v.latch !== s.v.latch;
  const flop = n.v.flop !== s.v.flop;
  return {
    ask: `${what}. Which outputs change?`,
    options: ["Only the latch", "Only the flip-flop", "Both", "Neither"],
    right: latch && flop ? "Both" : latch ? "Only the latch" : flop ? "Only the flip-flop" : "Neither",
  };
};
FlipFlop.random = () => ({ d: Array.from({ length: 12 }, () => Live.int(0, 1)).join("") });
