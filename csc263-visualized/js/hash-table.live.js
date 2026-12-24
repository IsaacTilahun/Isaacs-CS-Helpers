/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
HashTable.live = (() => {
  const run =
    (sign) =>
    (raw, ctx, x = ctx.x) =>
      Live.grow(
        HashTable,
        raw,
        ctx,
        { items: Live.words(raw.ops), make: (r, l) => ({ ...r, ops: l.join(" ") }) },
        sign + x
      );
  const press = (t, sign) => ({
    t,
    then: "new",
    do: (raw, ctx) => (/^\d{1,3}$/.test(ctx.x) ? run(sign)(raw, ctx) : "Use a whole number from 0 to 999."),
  });
  return {
    picks: [{ field: "method", label: "Collisions" }],
    slides: [{ field: "size", label: "Slots", min: 3, max: 23 }],
    box: { label: "Key", value: "31", next: () => String(Live.int(1, 60)) },
    buttons: [press("Insert", ""), press("Find", "?"), press("Delete", "-")],
    hits: [{ on: /^v(\d+)$/, says: "Delete", then: "new", do: (raw, ctx) => run("-")(raw, ctx, ctx.m[1]) }],
    tip: "Shrink the table to force collisions.",
  };
})();
