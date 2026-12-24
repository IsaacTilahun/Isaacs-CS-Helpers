/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
GraphSearch.guess = (s, n) => {
  const found = n.vertices.filter((v) => s.info[v].status === "new" && n.info[v].status !== "new");
  if (n.method === "bfs") {
    if (n.current !== s.current && n.current && s.line.length > 1)
      return { ask: "Which vertex leaves the queue next?", options: s.line.slice(0, 5), right: n.current };
    return null;
  }
  if (found.length !== 1 || !s.line.length) return null;
  const fresh = n.vertices.filter((v) => s.info[v].status === "new");
  if (fresh.length < 2) return null;
  const options = Live.choices(found[0], fresh);
  return {
    ask: "Depth-first goes on. Which vertex is discovered next?",
    options,
    right: found[0],
    parts: Object.fromEntries(options.map((v) => [v, v])),
  };
};
GraphSearch.random = () => {
  const links = Live.shuffle(["A-B", "A-C", "B-D", "C-D", "C-E", "D-F", "E-F", "B-E"]).slice(0, 7);
  return { method: Live.one(["bfs", "dfs"]), edges: links.join(" "), start: links[0][0] };
};
