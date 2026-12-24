/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Observer.live = (() => {
  const NAMES = Live.words(
    "Ana Ben Display Logger Cara Dev Eli Fay Gus Hana Ivo Jun Kim Leo Mia Noor Omar Pia Quinn Rosa"
  );
  const run = (raw, ctx, op) =>
    Live.grow(
      Observer,
      raw,
      ctx,
      { items: Live.rows(raw.ops), make: (r, l) => ({ ...r, ops: l.join("\n") }) },
      op
    );
  return {
    box: { label: "Bid", value: "50", next: (raw, end) => String(Math.min(999999, (end.bid || 0) + 15)) },
    buttons: [
      { t: "Place bid", then: "new", do: (raw, ctx) => run(raw, ctx, `bid ${ctx.x}`) },
      {
        t: "Add an observer",
        then: "new",
        do: (raw, ctx) => {
          const name = NAMES.find((n) => !ctx.s.list.includes(n));
          return name
            ? run(raw, ctx, `subscribe ${name}`)
            : "All twenty observers are in the list. Click one to unsubscribe it.";
        },
      },
    ],
    hits: [
      {
        on: /^o([A-Z]\w*)$/,
        says: "Subscribe or unsubscribe",
        then: "new",
        do: (raw, ctx) =>
          run(raw, ctx, `${ctx.s.list.includes(ctx.m[1]) ? "unsubscribe" : "subscribe"} ${ctx.m[1]}`),
      },
    ],
    tip: "Click an observer to unsubscribe it, or to let it back in.",
  };
})();
