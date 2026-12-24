/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
AvlTree.live = (() => {
  // Level by level: inserting in this order rebuilds the same tree with no rotations.
  const keys = (t) => {
    const out = [];
    const line = t ? [t] : [];
    while (line.length) {
      const n = line.shift();
      out.push(n.key);
      line.push(...[n.left, n.right].filter(Boolean));
    }
    return out;
  };
  const run = (raw, ctx, x) => ({ ...raw, start: keys(ctx.end.tree).join(" "), insert: String(x) });
  return {
    box: {
      label: "Key",
      value: "45",
      next: (raw, end) => String(Live.distinct(1, 1, 99, keys(end.tree))[0]),
    },
    buttons: [
      { t: "Insert", do: (raw, ctx) => run(raw, ctx, ctx.x) },
      {
        t: "Insert the next one up",
        do: (raw, ctx) => {
          const big = Math.max(0, ...keys(ctx.end.tree));
          return big > 998 ? "999 is the largest key allowed." : run(raw, ctx, big + 1);
        },
      },
    ],
    tip: "Keep inserting the next one up. A plain search tree would become a long line.",
  };
})();
