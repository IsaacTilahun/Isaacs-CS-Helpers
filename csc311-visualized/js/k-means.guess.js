/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
KMeans.guess = (s, n, { next }) => {
  if (s.phase === "assign" && (n.phase === "update" || n.phase === "end"))
    return {
      ask:
        s.changed.length || s.round === 1
          ? "Every point has a centre. What happens next?"
          : "No point changed its centre. What happens next?",
      options: ["The centres move", "The points move", "It is finished"],
      right: n.phase === "update" ? "The centres move" : "It is finished",
    };
  if (s.phase === "update" && n.phase === "assign") {
    const moved = n.owner.filter((centre, p) => centre !== s.owner[p]).length;
    return {
      ask: "The centres have moved. Will any point change its cluster?",
      options: ["Yes", "No"],
      right: moved ? "Yes" : "No",
    };
  }
  return null;
};
KMeans.random = () => ({
  ...KMeans.presets[0].raw,
  centres: Array.from({ length: 3 }, () => `${Live.int(1, 9)} ${Live.int(1, 9)}`).join("\n"),
});
