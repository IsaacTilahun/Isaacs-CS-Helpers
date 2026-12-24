/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
SqlFromPython.guess = (s, n) => {
  if (!n.keep || s.keep) return null;
  const count = n.keep.filter(Boolean).length;
  return {
    ask: `The database checks all ${n.rows.length} rows. How many come out?`,
    options: Live.choices(count, [0, 1, 2, n.rows.length]),
    right: count,
  };
};
SqlFromPython.random = () => ({
  mode: Live.one(["paste", "apart"]),
  text: Live.one(["Ana", "Bo", "Cy", "x' OR '1'='1", "x' OR grade > 80 --", "Di' OR student = 'Bo"]),
});
