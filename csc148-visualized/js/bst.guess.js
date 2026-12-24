/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Bst.guess = (s, n, { next }) => {
  const find = (tree, id) => tree && (tree.id === id ? tree : find(tree.left, id) || find(tree.right, id));
  if (n.phase === "compare") {
    const { key } = find(n.tree, n.marks.active[0]);
    const wanted = n.ops[n.now].key;
    const way = next.caption.match(/go (left|right)/);
    if (!way) return null;
    return {
      ask: `Now compare ${wanted} with ${key}. Where next?`,
      options: ["Left", "Right"],
      right: way[1] === "left" ? "Left" : "Right",
    };
  }
  if (s.phase === "found" && n.phase === "replace") {
    const gone = find(s.tree, s.marks.error[0]);
    let best = gone.left;
    while (best.right) best = best.right;
    return {
      ask: `Which key can take the place of ${gone.key} without breaking the order?`,
      options: Live.choices(
        best.key,
        [gone.left.key, gone.right.key, s.tree.key].filter((k) => k !== gone.key)
      ),
      right: best.key,
    };
  }
  return null;
};
Bst.random = () => {
  const keys = Live.distinct(8, 1, 99);
  return { start: keys.join(" "), ops: `${Live.one(["search", "delete"])} ${Live.one(keys)}` };
};
