/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Subqueries.guess = (s, n, { next }) => {
  if (n.i < 0 || !n.verdict || (n.i === s.i && s.verdict)) return null;
  const compare = next.caption.match(/^(\S+) > (\S+) is/);
  const [name] = n.outer[n.i];
  if (compare)
    return {
      ask: `${compare[1]} > ${compare[2]}? Is ${name}'s row in the answer?`,
      options: ["In", "Out"],
      right: n.verdict === "in" ? "In" : "Out",
    };
  if (n.query === "exists")
    return {
      ask: `NOT EXISTS looks for ${name}'s rows in Took. Is ${name} in the answer?`,
      options: ["In", "Out"],
      right: n.verdict === "in" ? "In" : "Out",
    };
  return null;
};
Subqueries.random = () => ({ query: Live.one(["once", "each", "exists"]), gone: "" });
