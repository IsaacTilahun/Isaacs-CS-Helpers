/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Reduction.guess = (s, n) => {
  if (n.set.length > s.set.length && s.set.length) {
    const line = s.set.length;
    const picked = s.set.map((id) => n.V.find((v) => v.id === id).l);
    const opposite = (literal) => (literal[0] === "¬" ? literal.slice(1) : `¬${literal}`);
    const literals = n.clauses[line];
    const isFree = (literal) => !picked.includes(opposite(literal));
    const free = literals.filter(isFree);
    const stuck = literals.filter((literal) => !isFree(literal));
    const have = `We have picked ${picked.join(" and ")}.`;
    if (free.length === 1 && stuck.length)
      return { ask: `${have} What can be picked from line ${line + 1}?`, options: literals, right: free[0] };
    if (stuck.length === 1)
      return {
        ask: `${have} What can not be picked from line ${line + 1}?`,
        options: literals,
        right: stuck[0],
        why: "It is the opposite of one already picked.",
      };
    return null;
  }
  if ((n.truth || n.failed) && !s.truth && !s.failed)
    return {
      ask: "So can the formula be made true?",
      options: ["Yes", "No"],
      right: n.failed ? "No" : "Yes",
    };
  return null;
};
Reduction.random = () => {
  const literal = (letter) => (Math.random() < 0.5 ? letter : `-${letter}`);
  return { clauses: Array.from({ length: 3 }, () => ["a", "b", "c"].map(literal).join(" ")).join("\n") };
};
