/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Deadlock.live = (() => {
  const write = (threads) => threads.map((t) => `${t.name}: ${t.locks.join(" ")}`).join("\n");
  const fresh = (raw, threads) => ({ ...raw, plan: write(threads), order: "", open: "" });
  return {
    buttons: [
      {
        t: "Add a thread",
        then: "start",
        do: (raw, { s }) => {
          const names = s.locks.length > 2 ? s.locks : [...new Set([...s.locks, "A", "B", "C"])];
          return fresh(raw, [
            ...s.threads,
            {
              name: Live.fresh(
                "T",
                s.threads.map((t) => t.name)
              ),
              locks: Live.shuffle(names).slice(0, 2),
            },
          ]);
        },
      },
    ],
    hits: [
      {
        on: /^t(T\d+)$/,
        says: "Let this thread move",
        then: "new",
        do: (raw, ctx) =>
          Live.grow(
            Deadlock,
            { ...raw, open: "yes" },
            ctx,
            {
              items: raw.open
                ? Live.words(raw.order)
                : Array(30)
                    .fill(ctx.s.threads.map((t) => t.name))
                    .flat(),
              make: (r, l) => ({ ...r, order: l.join(" ") }),
              tail: 0,
              idle: `${ctx.m[1]} cannot move. It is waiting for a lock, or it has finished.`,
            },
            ctx.m[1]
          ),
      },
      {
        on: /^(T\d+)$/,
        only: "tr",
        says: "Reverse its lock order",
        then: "start",
        do: (raw, { m, s }) =>
          fresh(
            raw,
            s.threads.map((t) => (t.name === m[1] ? { ...t, locks: t.locks.slice().reverse() } : t))
          ),
      },
    ],
    tail: 0,
    tip: "Click a thread in the drawing to let it take its next lock. Click a row to reverse its order.",
  };
})();
