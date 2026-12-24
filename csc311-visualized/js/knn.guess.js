/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Knn.guess = (s, n, { next }) => {
  if (n.result === null || s.result !== null) return null;
  const [circles, squares] = n.votes;
  if (circles === squares) return null;
  return {
    ask: `The nearest ${n.k === 1 ? "point has" : `${n.k} points have`} voted. What is the new point?`,
    options: ["Circle", "Square"],
    right: n.result ? "Square" : "Circle",
  };
};
Knn.random = () => ({
  ...Knn.presets[0].raw,
  k: String(Live.one([1, 3, 5])),
  x: String(Live.int(2, 9)),
  y: String(Live.int(2, 9)),
});
