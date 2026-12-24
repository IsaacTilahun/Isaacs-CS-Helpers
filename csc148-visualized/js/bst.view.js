/* The tree and the list of operations. */
Bst.view = (s) => {
  const tones = {};
  for (const id of s.skipped) tones[id] = "mute";
  for (const id of s.marks.done) tones[id] = "done";
  for (const id of s.marks.active) tones[id] = "active";
  for (const id of s.marks.error) tones[id] = "error";
  const edges = Object.fromEntries(
    [...s.marks.done, ...s.marks.active].map((id) => [
      id,
      s.marks.done.length > 1 || s.marks.active.includes(id) ? "done" : "",
    ])
  );
  const size = BinaryTree.inorder(s.tree).length;
  const tree = BinaryTree.draw(s.tree, {
    tones,
    edges,
    slots: Math.max(7, size + s.ops.filter((o, i) => o.kind === "insert" && i >= s.results.length).length),
    levels: 5,
    label: "Binary search tree",
  });
  const ops = s.ops.map((o, i) => ({
    k: "op" + i,
    tone: Draw.tone({ active: i === s.now, done: i < s.now }),
    t: `${o.kind} ${o.key}${i < s.now ? `: ${s.results[i]}` : ""}`,
  }));
  return (
    Draw.panel("", Draw.chips(ops), { k: "ops", w: 2000 }) +
    Draw.panel("", tree.html, { w: tree.w, k: "tree" })
  );
};
