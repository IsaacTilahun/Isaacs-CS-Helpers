/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Pointers.live = (() => {
  const add = (op) => (raw, ctx) => {
    const mine = raw.program === "own";
    return Live.grow(
      Pointers,
      { program: "own", ops: raw.ops || "" },
      mine ? ctx : { ...ctx, i: ctx.steps.length },
      { items: mine ? Live.rows(raw.ops) : [], make: (r, l) => ({ ...r, ops: l.join("\n") }), tail: 0 },
      typeof op === "string" ? op : op(ctx)
    );
  };
  return {
    box: { label: "*p =", value: "7", next: () => String(Live.int(1, 99)) },
    buttons: [
      {
        t: "Write",
        then: "new",
        do: (raw, ctx) =>
          /^\d{1,4}$/.test(ctx.x)
            ? add(`*p = ${ctx.x}`)(raw, ctx)
            : "Write a whole number through the pointer.",
      },
      ...["p++", "p--", "p = malloc", "free", "p = NULL"].map((op) => ({
        t: op === "free" ? "free(p)" : op,
        then: "new",
        do: add(op),
      })),
    ],
    tail: 0,
    hits: [
      {
        on: /^c(\d+)$/,
        says: "Point p here",
        then: "new",
        when: (raw, m, s) => raw.program === "own" && !!s && /^a\[/.test(Pointers.nameAt(s, +m[1])),
        do: (raw, ctx) => add(`p = &${Pointers.nameAt(ctx.s, +ctx.m[1])}`)(raw, ctx),
      },
    ],
    tip: "Each button is one line of C. In your own program, click a cell of a to point p at it.",
  };
})();
