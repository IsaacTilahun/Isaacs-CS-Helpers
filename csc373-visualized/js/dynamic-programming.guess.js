/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
DynamicProgramming.guess = (s, n, { i, steps }) => {
  if (n.phase !== "fill" || !n.cur || (i > 6 && i % 5) || n.options.length < 2) return null;
  const [r, c] = n.cur;
  const right = n.table[r][c];
  return {
    ask: "Each choice costs its cell plus the step. What goes in this box?",
    options: Live.choices(
      right,
      [right + 1, right + 2, right - 1, right + 3].filter((v) => v >= 0)
    ),
    right,
  };
};
DynamicProgramming.random = () => {
  const words = ["cat", "cart", "card", "bard", "bear", "tear"];
  const [from, to] = Live.shuffle(words).slice(0, 2);
  return { ...DynamicProgramming.presets[0].raw, from, to };
};
