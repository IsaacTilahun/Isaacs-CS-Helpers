/* What you can press, click and drag in this topic. Options: kit/player.js. */
CleanArchitecture.live = (() => {
  // People who signed up stay signed up.
  const go = (typo) => (raw, { x, end }) => ({ ...raw, username: x, repeat: raw.password + (typo ? "x" : ""), existing: end.users.slice(-5).join(", ") });
  return {
    box: { label: "Username", value: "mei", size: 6 },
    buttons: [{ t: "Sign up", then: "start", do: go(false) }, { t: "Sign up, passwords differ", then: "start", do: go(true) }],
    tip: "Sign up with the same name twice to see it refused.",
  };
})();
