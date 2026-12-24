/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Induction.guess = (s, n, { i }) => {
  const total = (s.size ** 2 - 1) / 3;
  if (i === 0)
    return {
      ask: `A ${s.size} by ${s.size} board has ${
        s.size ** 2
      } squares, and one is missing. How many pieces will it take?`,
      options: Live.choices(
        total,
        [total + 1, total - 1, s.size ** 2 / 4].filter((v) => v > 0)
      ),
      right: total,
      why: `Each piece covers 3 of the ${s.size ** 2 - 1} squares.`,
    };
  if (n.fresh.length === 1 && n.box > 2 - 1 && s.count === 0 && s.box < s.size)
    return {
      ask: "Three quarters have no missing square yet. How can one piece fix that?",
      options: ["Put it in a corner", "Put it in the middle, touching all three"],
      right: "Put it in the middle, touching all three",
    };
  return null;
};
Induction.random = () => {
  const n = Live.int(1, 3);
  return { n: String(n), row: String(Live.int(1, 2 ** n)), col: String(Live.int(1, 2 ** n)), base: "yes" };
};
