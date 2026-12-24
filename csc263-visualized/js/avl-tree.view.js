/* The tree, with balance factors above each node. */
AvlTree.view = (s) => {
  const tones = {};
  const notes = {};
  const edges = {};
  for (const id of s.marks.done) tones[id] = "done";
  for (const id of s.marks.active) tones[id] = "active";
  for (const id of s.marks.error) tones[id] = "error";
  for (const id of s.marks.edges) edges[id] = "active";
  const all = BinaryTree.inorder(s.tree);
  const b = (nd) => AvlTree.balance(nd);
  for (const nd of all) notes[nd.id] = b(nd) > 0 ? `+${b(nd)}` : b(nd) < 0 ? `\u2212${-b(nd)}` : "0";
  for (const id of s.stale) notes[id] = "?";
  const total =
    all.length + s.pending.length + (s.key !== null && !all.some((nd) => nd.key === s.key) ? 1 : 0);
  const tree = BinaryTree.draw(s.tree, {
    tones,
    notes,
    edges,
    slots: Math.max(7, total),
    levels: total > 7 ? 5 : 4,
    label: "AVL tree",
  });
  const chips = [
    ...s.done.map((k, i) => ({ k: "i" + i, t: k, tone: "done" })),
    ...(s.key === null ? [] : [{ k: "i" + s.done.length, t: s.key, tone: "active" }]),
    ...s.pending.map((k, i) => ({ k: "i" + (s.done.length + (s.key === null ? 0 : 1) + i), t: k })),
  ];
  return (
    Draw.panel("Insert", Draw.chips(chips), { k: "queue", w: 2000 }) +
    Draw.panel("", tree.html, { w: tree.w, k: "tree" })
  );
};
