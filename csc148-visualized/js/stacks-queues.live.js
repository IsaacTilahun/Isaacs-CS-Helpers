/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
StacksQueues.live = (() => {
  const grow = (raw, ctx, op) =>
    Live.grow(
      StacksQueues,
      raw,
      ctx,
      { items: Live.words(raw.ops), make: (r, list) => ({ ...r, ops: list.join(" ") }) },
      op
    );
  const letter = (raw) =>
    String.fromCharCode(65 + (Live.words(raw.ops).filter((o) => o !== "-").length % 26));
  return {
    tip: "Add a few items, then press Remove and guess what comes out of each.",
    box: { label: "Item", value: "X", size: 4, next: letter },
    buttons: [
      {
        t: "Add",
        then: "new",
        do: (raw, ctx) => (!ctx.x ? "Type something to add." : grow(raw, ctx, ctx.x)),
      },
      { t: "Remove", then: "new", do: (raw, ctx) => grow(raw, ctx, "-") },
    ],
  };
})();
