/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Fsm.guess = (s, n) => {
  const states = Object.keys(n.machine.next);
  if (n.next && !s.next)
    return {
      ask: `The machine is in state ${n.state} and the input is ${n.bits[n.i]}. Which state is next?`,
      options: Live.choices(n.next, states),
      right: n.next,
      parts: Object.fromEntries(Live.choices(n.next, states).map((state) => [state, state])),
    };
  return null;
};
Fsm.random = () => ({
  ...Fsm.presets[0].raw,
  machine: Live.one(["seq", "count"]),
  input: Array.from({ length: 6 }, () => Live.int(0, 1)).join(""),
});
