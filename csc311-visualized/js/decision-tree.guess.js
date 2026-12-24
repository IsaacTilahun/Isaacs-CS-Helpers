/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
DecisionTree.guess = (s, n) => {
  if (s.tries.length === 2 && !n.tries.length) {
    const [across, up] = s.tries;
    if (Math.abs(across.gain - up.gain) < 0.005) return null;
    return {
      ask: `The vertical line removes ${across.gain.toFixed(2)} bits, the horizontal one ${up.gain.toFixed(
        2
      )}. Which does the tree use?`,
      options: ["Vertical", "Horizontal"],
      right: across.gain > up.gain ? "Vertical" : "Horizontal",
    };
  }
  return null;
};
