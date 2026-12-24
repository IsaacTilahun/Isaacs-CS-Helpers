/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
SubsetConstruction.guess = (s, n, { steps }) => {
  if (!n.sym || !n.now || !n.target) return null;
  const { show } = SubsetConstruction;
  const pool = steps
    .map(({ state }) => state.target)
    .filter(Boolean)
    .map(show);
  const states = Object.keys(n.m.states);
  return {
    ask: `From ${show(n.now)}, read ${n.sym}. Where can the NFA be then?`,
    options: Live.choices(show(n.target), [
      ...pool,
      show(n.now),
      `{${states.join(", ")}}`,
      ...states.map((q) => `{${q}}`),
    ]),
    right: show(n.target),
  };
};
