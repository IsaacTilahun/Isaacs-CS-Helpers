/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
RaceCondition.live = (() => {
  const run = (who) => (raw, ctx) =>
    Live.grow(
      RaceCondition,
      { ...raw, open: "yes" },
      ctx,
      {
        items: [...raw.order, ...(raw.open ? "" : "ABABABABAB")],
        make: (r, l) => ({ ...r, order: l.join("") }),
        tail: 0,
        idle: "It cannot run now. It has finished, or it is waiting for the lock.",
      },
      who
    );
  return {
    picks: ["lock"],
    buttons: [
      { t: "Run thread A", then: "new", do: run("A") },
      { t: "Run thread B", then: "new", do: run("B") },
    ],
    tail: 0,
    tip: "You are the scheduler. Go back to the first step, then try to make the answer 1.",
  };
})();
