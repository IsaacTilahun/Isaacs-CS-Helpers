/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
PumpingLemma.guess = (s, n, { i }) => {
  if (i === 0) {
    const states = s.text.length / 2;
    return {
      ask: `The machine has ${states} states. After how many letters must it have been in some state twice?`,
      options: [states - 1, states, states + 1, states * 2],
      right: states,
      why: `By then it has been in ${
        states + 1
      } places, counting the start, and there are only ${states} states.`,
    };
  }
  if (n.verdict && !s.verdict) {
    const count = (letter) => s.text.split(letter).length - 1;
    const isPumped = count("a") !== count("b");
    return {
      ask: isPumped
        ? "This string should be rejected. What will the machine do?"
        : "This string should be accepted. What will the machine do?",
      options: ["Accept it", "Reject it"],
      right: n.verdict === "accepted" ? "Accept it" : "Reject it",
    };
  }
  return null;
};
