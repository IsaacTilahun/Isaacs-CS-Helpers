/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
MaxFlow.guess = (s, n) => {
  if (n.phase === "bottleneck") {
    const rooms = n.path.map((edge) => edge.room);
    return {
      ask: `The path is ${n.path
        .map((edge) => `${edge.u}-${edge.v} (${edge.room})`)
        .join(", ")}. How much can be pushed along it?`,
      options: Live.choices(n.bottleneck, rooms),
      right: n.bottleneck,
    };
  }
  if (n.phase === "stuck")
    return { ask: "Is there another path with room from s to t?", options: ["Yes", "No"], right: "No" };
  if (n.phase === "path" && s.phase !== "start")
    return { ask: "Is there another path with room from s to t?", options: ["Yes", "No"], right: "Yes" };
  return null;
};
MaxFlow.random = () => {
  const cap = () => Live.int(2, 9);
  return {
    edges: `s a ${cap()}\ns b ${cap()}\na c ${cap()}\na d ${cap()}\nb d ${cap()}\nc t ${cap()}\nd t ${cap()}`,
  };
};
