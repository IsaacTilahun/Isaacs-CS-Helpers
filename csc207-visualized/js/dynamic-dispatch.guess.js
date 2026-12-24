/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
DynamicDispatch.guess = (s, n, { steps }) => {
  if (s.phase === "start")
    return {
      ask: `Will the compiler allow ${s.method}()?`,
      options: ["Yes", "No"],
      right: steps.some((step) => step.state.error) ? "No" : "Yes",
    };
  if (s.phase === "compile" && n.phase === "run")
    return {
      ask: `Whose ${s.method}() runs?`,
      options: s.has.filter((name) => name.endsWith(`.${s.method}`)).map((name) => name.split(".")[0]),
      right: steps.at(-1).state.found,
    };
  return null;
};
DynamicDispatch.random = () => ({
  ...DynamicDispatch.presets[0].raw,
  type: Live.one(["Animal", "Dog"]),
  made: Live.one(["Dog", "Puppy"]),
  method: Live.one(["speak", "eat", "fetch"]),
});
