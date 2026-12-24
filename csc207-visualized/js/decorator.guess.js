/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Decorator.guess = (s, n) => {
  const now = Object.keys(n.totals).length;
  if (n.dir !== "out" || now === Object.keys(s.totals).length || now < 2) return null;
  const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
  const total = n.totals[n.at];
  const inside = n.totals[n.at - 1];
  const own = total - inside;
  return {
    ask: `The drink inside costs ${dollars(inside)}. What does ${n.layers[n.at]} answer?`,
    options: Live.choices(dollars(total), [own, inside, n.at % 2 ? total + own : inside - own].map(dollars)),
    right: dollars(total),
  };
};
Decorator.random = () => ({
  extras: Array.from({ length: Live.int(2, 4) }, () => Live.one(["Milk", "Sugar", "Cream"])).join(" "),
});
