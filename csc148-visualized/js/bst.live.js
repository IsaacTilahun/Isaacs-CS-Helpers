/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Bst.live = (() => {
  const keys = (t) => (t ? [t.key, ...keys(t.left), ...keys(t.right)] : []); // inserting in this order rebuilds the tree
  const find = (t, id) => t && (t.id === id ? t : find(t.left, id) || find(t.right, id));
  const run = (op, x) => (raw, ctx) => ({
    ...raw,
    start: keys(ctx.end.tree).join(" "),
    ops: `${op} ${x ? x(ctx) : ctx.x}`,
  });
  return {
    box: {
      label: "Key",
      value: "40",
      next: (raw, end) => String(Live.distinct(1, 1, 99, keys(end.tree))[0]),
    },
    buttons: [
      { t: "Insert", do: run("insert") },
      { t: "Search", do: run("search") },
      { t: "Delete", do: run("delete") },
    ],
    hits: [
      {
        on: /^n(\d+)$/,
        says: "Delete",
        do: (raw, ctx) => {
          const n = find(ctx.end.tree, +ctx.m[1]);
          return n ? run("delete", () => n.key)(raw, ctx) : null;
        },
      },
    ],
    tip: "Click a node to delete it.",
  };
})();
