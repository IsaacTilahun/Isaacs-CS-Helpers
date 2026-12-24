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
    types: [{ field: "pattern", size: 5, then: "start" }],
    slides: [{ field: "group", label: "Group size", min: 2, max: 8, then: "start" }],
    buttons: [feed("0"), feed("1")],
    tip: "Type a pattern of 0s and 1s, and the machine that finds it is built for you. Then feed it bits.",
  };
})();
