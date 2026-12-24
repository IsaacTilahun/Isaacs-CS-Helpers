/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
WaitZombie.live = (() => {
  const run = (who) => (raw, ctx) =>
    Live.grow(
      WaitZombie,
      { ...raw, open: "yes" },
      ctx,
      {
        items: [...raw.order],
        make: (r, l) => ({ ...r, order: l.join("") }),
        tail: 0,
        idle: "It cannot run now. It is waiting, finished, or not created yet.",
      },
      who
    );
  return {
    picks: ["waits"],
    buttons: [
      { t: "Run the parent", then: "new", do: run("P") },
      { t: "Run the child", then: "new", do: run("C") },
    ],
    tail: 0,
    tip: "You are the scheduler. Go back a step to choose differently.",
  };
})();
