/* What you can press, click and drag in this topic. Options: kit/player.js. */
Heap.live = (() => {
  const now = (ctx) => ctx.end.A.map((n) => n.v);
  return {
    box: { label: "Number", value: "50", next: () => String(Live.int(1, 99)) },
    buttons: [
      { t: "Insert", do: (raw, ctx) => (ctx.end.A.length > 13 ? "Fourteen items is all that fits here. Remove one first." : { list: now(ctx).join(" "), op: "insert", x: ctx.x }) },
      { t: "Remove the largest", do: (raw, ctx) => (ctx.end.A.length < 2 ? "Leave at least one item in the heap." : { list: now(ctx).join(" "), op: "extract", x: "" }) },
      { t: "Shuffle and build", then: "start", do: (raw, ctx) => ({ list: Live.shuffle(now(ctx)).join(" "), op: "build", x: "" }) },
    ],
  };
})();
