/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Recursion.guess = (s, n) => {
  if (n.returned === null || n.returned === s.returned || !n.stack.length) return null;
  const { call, value } = n.stack.at(-1);
  if (call.length > 40 || typeof value !== "number") return null;
  const waiting = s.stack.at(-1).value ?? 1;
  return {
    ask: `What does ${call} return?`,
    options: Live.choices(
      value,
      [value + 1, value - 1, value + waiting, 0].filter((v) => v >= 0)
    ),
    right: value,
  };
};
Recursion.random = () => ({
  ...Recursion.presets[0].raw,
  fn: Live.one(["factorial", "fib"]),
  n: String(Live.int(3, 5)),
});
