/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
CleanArchitecture.live = (() => {
  // People who signed up stay signed up.
  const go =
    (typo) =>
    (raw, { x, end }) => ({
      ...raw,
      username: x,
      repeat: raw.password + (typo ? "x" : ""),
      existing: end.users.slice(-200).join(", "),
    });
  return {
    picks: [{ field: "show", then: "stay" }],
    box: { label: "Username", value: "mei", size: 6 },
    buttons: [
      { t: "Sign up", then: "start", do: go(false) },
      { t: "Sign up, passwords differ", then: "start", do: go(true) },
    ],
    tip: "Watch the interactor call the presenter, then switch to the other arrows and look at the same pair.",
  };
})();
