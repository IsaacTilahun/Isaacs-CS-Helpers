/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
LinearProgramming.guess = (s, n) => {
  const value = ([x, y]) => +(n.goal[0] * x + n.goal[1] * y).toFixed(2);
  const show = ([x, y]) => `(${+x.toFixed(2)}, ${+y.toFixed(2)})`;
  const corners = n.poly;
  if (s.at && n.at && String(s.at) !== String(n.at)) {
    const here = corners.findIndex((corner) => String(corner) === String(s.at));
    const beside = [corners.at(here - 1), corners[(here + 1) % corners.length]];
    if (here < 0 || value(beside[0]) === value(beside[1])) return null;
    return {
      ask: `The goal is ${n.goal[0]}x + ${n.goal[1]}y. Which neighbour of ${show(s.at)} is better?`.replace(
        "+ -",
        "- "
      ),
      options: beside.map(show),
      right: show(n.at),
    };
  }
  if (n.best && !s.best && s.at)
    return {
      ask: `The goal is ${value(s.at)} here. Is a neighbouring corner better?`,
      options: ["Yes", "No"],
      right: "No",
    };
  if (!s.at && n.at)
    return {
      ask: "Where can the best point be?",
      options: ["In the middle", "At a corner"],
      right: "At a corner",
    };
  return null;
};
LinearProgramming.random = () => ({
  goal: `${Live.int(1, 6)} ${Live.int(1, 6)}`,
  rules: `1 0 ${Live.int(3, 6)}\n0 1 ${Live.int(3, 6)}\n1 1 ${Live.int(7, 9)}`,
});
