/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Select.live = (() => {
  const people = (s) => s.fds.map((f) => f.who).filter((w) => w !== "new clients");
  const run = (raw, ctx, line) =>
    Live.grow(
      Select,
      raw,
      ctx,
      { items: Live.rows(raw.events), make: (r, l) => ({ ...r, events: l.join("\n") }) },
      line
    );
  const join = (raw, ctx) => {
    const name = Live.words("Ana Bo Cy Di Eve Fay Gus Hal Ivy Jo Kit Lea Mo Nia Oz Pat Quin Ray Sue Ty").find(
      (n) => !people(ctx.s).includes(n)
    );
    return name ? run(raw, ctx, `${name} joins`) : "All twenty clients are connected. Let one leave first.";
  };
  const need = (f) => (raw, ctx) =>
    people(ctx.s).length ? run(raw, ctx, f(people(ctx.s))) : "Nobody is connected yet.";
  return {
    picks: ["rebuild"],
    buttons: [
      { t: "New client", then: "new", do: join },
      { t: "Everyone writes", then: "new", do: need((p) => p.map((n) => `${n} says hi`).join(", ")) },
      { t: "Last one leaves", then: "new", do: need((p) => `${p.at(-1)} leaves`) },
    ],
    hits: [
      {
        on: /^fd(\d+)$/,
        says: "Send a message on this connection",
        then: "new",
        do: (raw, ctx) => {
          const who = ctx.s.fds.find((f) => f.fd === +ctx.m[1])?.who;
          return !who ? null : who === "new clients" ? join(raw, ctx) : run(raw, ctx, `${who} says hi`);
        },
      },
    ],
    tip: "Click a connection to send a message on it.",
  };
})();
