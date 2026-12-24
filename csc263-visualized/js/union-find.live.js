/* What you can press, click and drag in this topic. Options: kit/player.js. */
UnionFind.live = (() => {
  const run = (raw, ctx, op) => Live.grow(UnionFind, raw, ctx, { items: Live.words(raw.ops), make: (r, l) => ({ ...r, ops: l.join(" ") }) }, op);
  return {
    picks: [{ field: "tricks" }],
    buttons: [{ t: "Join two at random", then: "new", do: (raw, ctx) => { const [a, b] = Live.shuffle([..."ABCDEFGH"]); return run(raw, ctx, `${a}-${b}`); } }],
    link: { on: /^([A-H])$/, only: "g", then: "new", do: (raw, ctx) => run(raw, ctx, `${ctx.a[1]}-${ctx.b[1]}`) },
    hits: [{ on: /^([A-H])$/, only: "g", says: "Find the root of", then: "new", do: (raw, ctx) => run(raw, ctx, ctx.m[1]) }],
    tip: "Drag one letter onto another to join their sets. Click a letter to find its root.",
  };
})();
