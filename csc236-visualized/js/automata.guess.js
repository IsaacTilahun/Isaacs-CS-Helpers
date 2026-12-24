/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Automata.guess = (s, n, { steps }) => {
  const show = (states) => (states.length ? `{${states.join(", ")}}` : "Nowhere");
  if (n.phase === "read") {
    const pool = [s.active, ...steps.map((step) => step.state.active)].map(show);
    const every = Object.keys(s.machine.states);
    return {
      ask: `Read ${n.text[s.pos]}. Where can the machine be after that?`,
      options: Live.choices(show(n.active), [...new Set([...pool, show(every), show(every.slice(0, 1))])]),
      right: show(n.active),
    };
  }
  if (n.phase === "end")
    return {
      ask: "The input is finished. What does the machine say?",
      options: ["Accept", "Reject"],
      right: n.verdict === "accept" ? "Accept" : "Reject",
    };
  return null;
};
Automata.random = () => ({
  ...Automata.presets[0].raw,
  machine: Live.one(["thirdLast", "union"]),
  text: Array.from({ length: Live.int(3, 6) }, () => Live.one("ab".split(""))).join(""),
});
