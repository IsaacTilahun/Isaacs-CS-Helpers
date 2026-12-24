/* What you can press, click and drag in this topic. Options: kit/player.js. */
StacksQueues.live = (() => {
  const grow = (raw, ctx, op) => Live.grow(StacksQueues, raw, ctx, { items: Live.words(raw.ops), make: (r, list) => ({ ...r, ops: list.join(" ") }) }, op);
  const letter = (raw) => String.fromCharCode(65 + (Live.words(raw.ops).filter((o) => o !== "-").length % 26));
  return {
    box: { label: "Item", value: "X", size: 4, next: letter },
    buttons: [
      { t: "Add", then: "new", do: (raw, ctx) => (!ctx.x ? "Type something to add." : ctx.s.stack.length > 6 ? "Seven items is all that fits here. Remove one first." : grow(raw, ctx, ctx.x)) },
      { t: "Remove", then: "new", do: (raw, ctx) => grow(raw, ctx, "-") },
    ],
  };
})();
