/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Fsm.live = (() => {
  const feed = (b) => ({
    t: `Clock in ${b}`,
    then: "new",
    do: (raw, ctx) =>
      Live.grow(Fsm, raw, ctx, { items: [...raw.input], make: (r, l) => ({ ...r, input: l.join("") }) }, b),
  });
  return {
    picks: ["machine"],
    buttons: [feed("0"), feed("1")],
    tip: "Feed it one bit per clock. Go back to the first step to start over.",
  };
})();
