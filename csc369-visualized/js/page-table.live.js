/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
PageTable.live = (() => {
  const run = (raw, ctx, a) =>
    Live.grow(
      PageTable,
      raw,
      ctx,
      { items: Live.words(raw.addresses), make: (r, l) => ({ ...r, addresses: l.join(" ") }) },
      a
    );
  const hex = (v) => "0x" + v.toString(16).toUpperCase().padStart(3, "0");
  return {
    box: { label: "Virtual address", value: "0x2C8", size: 5, next: () => hex(Live.int(0, 4095)) },
    buttons: [
      {
        t: "Access",
        then: "new",
        do: (raw, ctx) => (ctx.x ? run(raw, ctx, ctx.x) : "Type an address, such as 0x2C8."),
      },
      {
        t: "Access the byte after the last one",
        then: "new",
        do: (raw, ctx) => run(raw, ctx, hex(Math.min(4095, (ctx.s.address?.value ?? -1) + 1))),
      },
    ],
    tip: "Stay on one page and it hits. Jump around and it misses.",
  };
})();
