/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Pca.guess = (s, n) => {
  if (n.tried.length > s.tried.length && s.tried.length) {
    const [angle, kept] = n.tried.at(-1);
    const before = s.tried.at(-1)[1];
    if (kept === before) return null;
    return {
      ask: `The line keeps ${before}% of the ${
        s.centre ? "spread" : "squared distance"
      }. Turn it to ${angle}°. Does it keep more?`,
      options: ["More", "Less"],
      right: kept > before ? "More" : "Less",
    };
  }
  return null;
};
