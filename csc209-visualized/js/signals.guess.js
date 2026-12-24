/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Signals.guess = (s, n, { next }) => {
  const options = ["The handler runs", "The program is killed", "It has to wait", "Nothing"];
  if (n.arrow && !s.arrow && n.pending)
    return {
      ask: `${s.signal} is about to arrive, but it is blocked. What happens?`,
      options,
      right: options[2],
    };
  if (s.arrow && !s.pending && (n.inHandler || n.dead))
    return {
      ask: `What does ${s.signal} do to this program?`,
      options,
      right: n.inHandler ? options[0] : options[1],
    };
  if (/^Stop holding back/.test(next.caption) && s.pending)
    return {
      ask: "The block ends next. How many times will the handler run?",
      options: ["0", "1", "2"],
      right: "1",
    };
  if (n.dead && !s.dead)
    return { ask: `${s.signal} is about to arrive. What happens?`, options, right: options[1] };
  return null;
};
Signals.random = () => ({
  setup: Live.one(["handler", "none", "block"]),
  signal: "SIGINT",
  after: String(Live.int(3, 4)),
});
