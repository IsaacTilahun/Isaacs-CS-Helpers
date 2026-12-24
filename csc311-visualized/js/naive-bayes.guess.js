/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
NaiveBayes.guess = (s, n) => {
  if (n.end) {
    const [spam, normal] = n.share;
    if (Math.abs(spam - normal) < 0.02) return null;
    return {
      ask: "All words are used. What is the answer?",
      options: ["Spam", "Normal"],
      right: spam > normal ? "Spam" : "Normal",
    };
  }
  if (n.now < 0) return null;
  const change = n.share[0] - s.share[0];
  if (Math.abs(change) < 0.01) return null;
  const { word, counts, of } = n.rows.at(-1);
  return {
    ask: `"${word}" is ${counts[0]} of the ${of[0]} spam words and ${counts[1]} of the ${of[1]} normal words. What happens to the chance of spam?`,
    options: ["It goes up", "It goes down"],
    right: change > 0 ? "It goes up" : "It goes down",
  };
};
NaiveBayes.random = () => {
  const message = Live.shuffle(["free", "money", "lunch", "exam", "now", "noon", "win", "notes"])
    .slice(0, 3)
    .join(" ");
  return { ...NaiveBayes.presets[0].raw, message };
};
