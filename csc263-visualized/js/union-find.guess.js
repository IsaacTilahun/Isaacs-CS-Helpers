/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
UnionFind.guess = (s, n, { next }) => {
  const same = s.roots.length === 2 && s.roots[0] === s.roots[1];
  if (s.roots.length === 2 && !same && n.roots.length === 1) {
    const [a, b] = s.roots;
    const top = n.roots[0];
    if (s.rank[a] === s.rank[b])
      return {
        ask: `Both ranks are ${s.rank[a]}. What will the rank of the new root be?`,
        options: [s.rank[a], s.rank[a] + 1, s.rank[a] + 2],
        right: n.rank[top],
      };
    if (n.tricks)
      return {
        ask: `The ranks are ${s.rank[a]} for ${a} and ${s.rank[b]} for ${b}. Which one stays the root?`,
        options: [a, b],
        right: top,
      };
  }
  if (/^Find both roots/.test(next.caption)) {
    const [, x, y] = n.op.match(/join (\S+) and (\S+)/);
    return {
      ask: `Next, join ${x} and ${y}. Are they already in the same set?`,
      options: ["Yes", "No"],
      right: n.roots[0] === n.roots[1] ? "Yes" : "No",
    };
  }
  return null;
};
UnionFind.random = () => {
  const [a, b, c, d, e] = Live.shuffle("ABCDEFGH".split(""));
  return {
    ops: `${a}-${b} ${c}-${d} ${Live.one([a, b])}-${Live.one([c, d])} ${e}-${a} ${b}-${Live.one([c, d])}`,
    tricks: "yes",
  };
};
