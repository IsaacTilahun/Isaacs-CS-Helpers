/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
TreeTraversal.guess = (s, n) => {
  if (n.out.length !== s.out.length + 1) return null;
  const left = s.slots.map((label, i) => i).filter((i) => s.slots[i] !== null && !s.out.includes(i));
  if (left.length < 2) return null;
  const name = (i) => s.slots[i];
  const chosen = [n.now, ...left.filter((i) => i !== n.now)].slice(0, 4);
  const areDifferent = new Set(chosen.map(name)).size === chosen.length;
  return {
    ask: "Which node is visited next?",
    options: Live.choices(name(n.now), chosen.map(name)),
    right: name(n.now),
    parts: areDifferent ? Object.fromEntries(chosen.map((i) => [name(i), `n${i}`])) : {},
  };
};
TreeTraversal.random = () => {
  const letters = Live.shuffle("ABCDEFG".split(""));
  const gap = Live.int(3, 6);
  return {
    tree: letters.map((letter, i) => (i === gap ? "-" : letter)).join(" "),
    order: Live.one(["pre", "in", "post"]),
  };
};
