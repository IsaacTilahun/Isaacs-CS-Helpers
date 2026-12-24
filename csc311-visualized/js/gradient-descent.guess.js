/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
GradientDescent.guess = (s, n, { i }) => {
  if (n.phase !== "move" || i > 8) return null;
  if (i % 2) {
    const slope = s.g.w;
    if (Math.abs(slope) < 0.05) return null;
    return {
      ask: `The slope for w is ${slope.toFixed(2)}. Which way does w move?`,
      options: ["Up", "Down"],
      right: slope < 0 ? "Up" : "Down",
      why: "It moves against the slope, to go downhill.",
    };
  }
  return {
    ask: `The learning rate is ${n.rate}. Will the next step make the loss smaller?`,
    options: ["Yes", "No, it overshoots"],
    right: n.losses.at(-1) < s.losses.at(-1) ? "Yes" : "No, it overshoots",
  };
};
GradientDescent.random = () => ({
  ...GradientDescent.presets[0].raw,
  rate: Live.one(["0.02", "0.1", "0.2", "0.57", "0.7"]),
});
