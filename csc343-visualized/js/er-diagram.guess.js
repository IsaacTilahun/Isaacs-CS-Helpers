/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
ErDiagram.guess = (s, n) => {
  if (!n.linked || n.kind === "oo") return null; // with one to one, either side is right
  const own = "In a table of its own";
  const word = (end) => (end === "m" ? "many" : "one");
  return {
    ask: `The end at ${n.a.name} says "${word(n.kind[0])}", the end at ${n.b.name} says "${word(
      n.kind[1]
    )}". Where does the link go?`,
    options: [`In ${n.a.name}`, `In ${n.b.name}`, own],
    right: n.kind === "mm" ? own : `In ${n.kind === "mo" ? n.a.name : n.b.name}`,
  };
};
ErDiagram.random = () => ({ ...Live.one(ErDiagram.presets).raw, kind: Live.one(["mm", "om", "mo"]) });
