/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Exceptions.guess = (s, n, { steps }) => {
  if (s.phase === "throw")
    return {
      ask: "Who catches it?",
      options: ["load", "main", "Nobody"],
      right: steps.map((step) => step.state.handled).find(Boolean) || "Nobody",
    };
  if (n.phase === "finally" && s.phase !== "finally")
    return {
      ask: "Does load's finally block still run?",
      options: ["Yes, always", "No, load was cut short"],
      right: "Yes, always",
    };
  return null;
};
Exceptions.random = () => {
  const pick = (name) => Live.one(Exceptions.fields.find((field) => field.name === name).options)[0];
  return { thrown: pick("thrown"), load: pick("load"), main: pick("main") };
};
