/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
BoundedBuffer.live = (() => {
  const run = (who) => (raw, ctx) =>
    Live.grow(
      BoundedBuffer,
      { ...raw, open: "yes" },
      ctx,
      {
        items: [...raw.order],
        make: (r, l) => ({ ...r, order: l.join("") }),
        tail: 0,
        idle: "It is asleep. Only the other thread can wake it.",
      },
      who
    );
  return {
    picks: ["swap"],
    slides: [{ field: "size", label: "Places", min: 1, max: 8, then: "stay" }],
    buttons: [
      { t: "Run the producer", then: "new", do: run("P") },
      { t: "Run the consumer", then: "new", do: run("C") },
    ],
    tail: 0,
    tip: "You are the scheduler. Go back a step to choose differently.",
  };
})();
