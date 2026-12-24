/* Dijkstra's algorithm: always finish the closest vertex that is left. */
const ShortestPaths = (VISUALIZATIONS.ShortestPaths = (() => {
  const roads = "A-B 4, A-C 1, B-C 2, B-D 5, C-E 8, D-E 3, D-F 6, E-F 1";
  return {
    colours: {
      active: "Being worked on now",
      done: "Final, no shorter way can turn up",
      error: "Not shorter, so ignored",
    },
    pseudocode: () => [
      "distance to the start = 0, to all others = \u221e",
      "while some vertex is not final:",
      "  u = the closest one that is not final",
      "  u is now final",
      "  for each neighbour v of u that is not final:",
      "    if distance(u) + cost(u, v) < distance(v):",
      "      write that down as the new distance(v)",
    ],
    fields: [
      { name: "edges", label: "Edges", type: "lines", rows: 3, hint: "Like A-B 4, separated by commas." },
      { name: "start", label: "Start at", type: "text" },
    ],
    presets: [
      { label: "A cheaper way round", raw: { edges: roads, start: "A" } },
      { label: "Start at F", raw: { edges: roads, start: "F" } },
      {
        label: "One long road, many short ones",
        raw: { edges: "A-E 9, A-B 2, B-C 2, C-D 2, D-E 2", start: "A" },
      },
      { label: "No way to reach some", raw: { edges: "A-B 3, B-C 1, D-E 2", start: "A" } },
    ],
    parseInput(raw) {
      const graph = WeightedGraph.parse(raw.edges);
      if (graph.error) return { ok: false, error: graph.error };
      const start =
        String(raw.start ?? "")
          .trim()
          .toUpperCase() || graph.vertices[0];
      if (!graph.vertices.includes(start))
        return {
          ok: false,
          error: `${start.slice(0, 8)} is not in the graph. Start at one of ${Draw.some(graph.vertices)}.`,
        };
      return { ok: true, input: { ...graph, start } };
    },
    generateSteps({ edges, vertices, start }) {
      const links = edges.map(([u, v, w]) => ({ id: u + v, u, v, w }));
      const distance = Object.fromEntries(vertices.map((v) => [v, v === start ? 0 : null]));
      const from = Object.fromEntries(vertices.map((v) => [v, null]));
      const final = [];
      let now = null; // the vertex being finished
      let look = null; // { id, to, sum, isShorter }: the road being tried
      const { steps, say } = Track(() => ({
        edges: links,
        vertices,
        start,
        distance,
        from,
        final,
        now,
        look,
      }));

      say(
        `${start} is 0 away from itself. No road to the others has been tried yet, so they get \u221e.`,
        {},
        1
      );
      for (;;) {
        const left = vertices.filter((v) => !final.includes(v) && distance[v] !== null);
        if (!left.length) break;
        now = left.reduce((best, v) => (distance[v] < distance[best] ? v : best));
        final.push(now);
        look = null;
        say(
          left.length === 1
            ? `${now} is the only one left with a distance: ${distance[now]}. It is final.`
            : `${now} is the closest one left, at ${distance[now]}. Any other way to it would start out longer, so ${distance[now]} is final.`,
          {},
          4
        );
        for (const { id, u, v, w } of links) {
          if (u !== now && v !== now) continue;
          const to = u === now ? v : u;
          if (final.includes(to)) continue;
          const sum = distance[now] + w;
          const before = distance[to];
          const isShorter = before === null || sum < before;
          look = { id, to, sum, isShorter };
          if (isShorter) {
            distance[to] = sum;
            from[to] = now;
          }
          const way = `To ${to} through ${now}: ${distance[now]} + ${w} = ${sum}.`;
          if (before === null) say(`${way} That is the first way found, so write it down.`, {}, 7);
          else if (isShorter)
            say(`${way} That beats ${before}, so cross out ${before} and write ${sum}.`, {}, 7);
          else say(`${way} That does not beat ${before}, so nothing changes.`, {}, 6);
        }
      }
      now = null;
      look = null;
      const lost = vertices.filter((v) => distance[v] === null);
      say(
        lost.length
          ? `Done. There is no way from ${start} to ${Draw.some(lost)}, so ${
              lost.length === 1 ? "it stays" : "they stay"
            } at \u221e.`
          : `Done. The thick roads are the shortest ways from ${start} to everywhere.`
      );
      return steps;
    },
  };
})());
