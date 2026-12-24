/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
ShortestPaths.guess = (s, n) => {
  if (n.look && n.look.id !== s.look?.id) {
    const before = s.distance[n.look.to];
    if (before === null) return null;
    const { w } = n.edges.find((edge) => edge.id === n.look.id);
    return {
      ask: `${n.look.to} is ${before} away so far. Through ${n.now} it is ${
        n.distance[n.now]
      } + ${w}. Is that shorter?`,
      options: ["Yes", "No"],
      right: n.look.isShorter ? "Yes" : "No",
    };
  }
  if (n.now && n.now !== s.now) {
    const waiting = s.vertices.filter((v) => !s.final.includes(v) && s.distance[v] !== null);
    const isTie = waiting.some((v) => v !== n.now && s.distance[v] === s.distance[n.now]);
    if (waiting.length < 2 || isTie) return null;
    const options = Live.choices(n.now, waiting);
    return {
      ask: "Which vertex becomes final next?",
      options,
      right: n.now,
      parts: Object.fromEntries(options.map((v) => [v, v])),
    };
  }
  return null;
};
ShortestPaths.random = () => {
  const roads = ["A-B", "A-C", "B-C", "B-D", "C-E", "D-E", "D-F", "E-F"];
  return { edges: roads.map((road) => `${road} ${Live.int(1, 9)}`).join(", "), start: Live.one(["A", "F"]) };
};
