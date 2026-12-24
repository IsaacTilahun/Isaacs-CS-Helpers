/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
VertexCover.guess = (s, n) => {
  if (n.look && n.look !== s.look) {
    const [u, v] = n.edges.find(([a, b]) => a + b === n.look);
    const isCovered = s.cover.includes(u) || s.cover.includes(v);
    return {
      ask: `The next edge is ${u}-${v}. Is it covered already?`,
      options: ["Yes", "No, take both ends"],
      right: isCovered ? "Yes" : "No, take both ends",
    };
  }
  return null;
};
VertexCover.random = () => ({
  edges: Live.shuffle(["A-B", "A-C", "B-D", "C-D", "C-E", "D-F", "E-F", "B-E"]).slice(0, 6).join(" "),
});
