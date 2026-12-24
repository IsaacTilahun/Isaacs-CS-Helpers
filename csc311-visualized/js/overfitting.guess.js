/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Overfitting.guess = (s, n) => {
  if (n.best !== undefined && s.best === undefined) {
    const lowest = n.best;
    const top = n.errors.length;
    return {
      ask: "Which degree should you choose?",
      options: Live.choices(
        lowest,
        [1, top, lowest + 1, lowest - 1].filter((d) => d > 0 && d <= top)
      ),
      right: lowest,
      why: "Go by the points the curve has never seen.",
    };
  }
  if (n.errors?.length > (s.errors?.length ?? 0) && n.errors.length > 1) {
    const [before, after] = n.errors.slice(-2).map(([, validation]) => validation);
    return {
      ask: `Degree ${n.errors.length} is next. Will it do better on the points it has never seen?`,
      options: ["Yes", "No"],
      right: after < before ? "Yes" : "No",
    };
  }
  return null;
};
Overfitting.random = () => ({ n: String(Live.one([10, 15, 40])), seed: String(Live.int(1, 30)), extra: "" });
