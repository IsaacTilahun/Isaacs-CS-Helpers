/* Breadth-first and depth-first search on an undirected graph. No DOM. */
const GraphSearch = (VISUALIZATIONS.GraphSearch = (() => {
  const parseInput = (raw) => {
    const parts = String(raw.edges ?? "")
      .toUpperCase()
      .split(/[\s,]+/)
      .filter(Boolean);
    if (!parts.length) return { ok: false, error: "Enter at least one edge, for example A-B." };
    const vertices = new Set();
    const edges = [];
    const seen = new Set();
    for (const p of parts) {
      if (/^[A-Z]$/.test(p)) {
        vertices.add(p);
        continue;
      }
      const m = p.match(/^([A-Z])-([A-Z])$/);
      if (!m)
        return {
          ok: false,
          error: `"${p}" should be an edge like A-B, or one letter for a vertex with no edges.`,
        };
      const [u, v] = [m[1], m[2]].sort();
      if (u === v) return { ok: false, error: `${p} joins ${u} to itself. Remove it.` };
      if (seen.has(u + v)) return { ok: false, error: `The edge ${u}-${v} is listed twice.` };
      seen.add(u + v);
      vertices.add(u).add(v);
      edges.push([u, v]);
    }
    if (edges.length > 150) return { ok: false, error: Parse.over(edges.length, 150, "edges") };
    const start = String(raw.start ?? "")
      .trim()
      .toUpperCase();
    if (!vertices.has(start))
      return {
        ok: false,
        error: `The start vertex ${
          start ? `"${start}" is not in the graph` : "is missing"
        }. Pick one of ${Draw.some([...vertices].sort())}.`,
      };
    if (raw.method !== "bfs" && raw.method !== "dfs") return { ok: false, error: "Pick a search." };
    return { ok: true, input: { method: raw.method, vertices: [...vertices].sort(), edges, start } };
  };

  const setup = ({ method, vertices, edges }) => {
    const near = Object.fromEntries(vertices.map((v) => [v, []]));
    for (const [u, v] of edges) near[u].push(v), near[v].push(u);
    for (const v of vertices) near[v].sort();
    const info = Object.fromEntries(
      vertices.map((v) => [v, { status: "new", dist: null, d: null, f: null, parent: null }])
    );
    const steps = [];
    const live = { current: null, line: [], time: 0 };
    const push = (codeLine, caption, look = null) =>
      steps.push({
        caption,
        codeLine,
        state: {
          method,
          vertices,
          edges,
          info: JSON.parse(JSON.stringify(info)),
          current: live.current,
          line: live.line.slice(),
          time: live.time,
          look,
        },
      });
    return { near, info, steps, live, push };
  };

  const bfs = (input) => {
    const { near, info, steps, live, push } = setup(input);
    push(
      undefined,
      `Breadth-first search from ${input.start}. Every other vertex starts at distance \u221e.`
    );
    info[input.start].status = "waiting";
    info[input.start].dist = 0;
    live.line.push(input.start);
    push(1, `${input.start} is 0 steps from itself. Mark it as found and put it in the queue.`);
    while (live.line.length) {
      const u = live.line.shift();
      live.current = u;
      push(3, `Take ${u} from the front of the queue. It is at distance ${info[u].dist}.`);
      for (const v of near[u]) {
        if (info[v].status === "new") {
          info[v] = { ...info[v], status: "waiting", dist: info[u].dist + 1, parent: u };
          live.line.push(v);
          push(
            6,
            `${v} is new. It is one step past ${u}, so its distance is ${info[v].dist}. Add it to the back of the queue.`,
            v
          );
        } else push(5, `${v} was already found at distance ${info[v].dist}, so skip it.`, v);
      }
      info[u].status = "finished";
      push(4, `${u} has no more neighbours to check. It is finished.`);
    }
    live.current = null;
    const missed = input.vertices.filter((v) => info[v].dist === null);
    push(
      undefined,
      `The queue is empty, so the search is over. ${
        missed.length
          ? `${Draw.some(missed)} cannot be reached from ${input.start} and stay${
              missed.length === 1 ? "s" : ""
            } at \u221e.`
          : `Each distance is the fewest edges from ${input.start}.`
      }`
    );
    return steps;
  };

  const dfs = (input) => {
    const { near, info, steps, live, push } = setup(input);
    push(undefined, `Depth-first search from ${input.start}. The clock starts at 0.`);
    const visit = (u, from) => {
      info[u] = { ...info[u], status: "waiting", d: ++live.time, parent: from };
      live.line.push(u);
      live.current = u;
      push(
        3,
        `${from ? `${u} is new, so go deeper into it from ${from}.` : `Start at ${u}.`} Discovered at time ${
          info[u].d
        }, and pushed on the stack.`,
        from
      );
      for (const v of near[u]) {
        if (v === from) continue;
        if (info[v].status === "new") {
          visit(v, u);
          live.current = u;
        } else push(5, `From ${u}, ${v} was already discovered, so skip it.`, v);
      }
      info[u].f = ++live.time;
      info[u].status = "finished";
      live.line.pop();
      live.current = u;
      push(
        6,
        `${u} has nowhere new to go. It finishes at time ${info[u].f} and comes off the stack${
          from ? `, back to ${from}` : ""
        }.`
      );
    };
    visit(input.start, null);
    for (const v of input.vertices)
      if (info[v].status === "new") {
        live.current = null;
        push(
          1,
          `The stack is empty but ${v} was never found, so it is in another part of the graph. Start again there.`
        );
        visit(v, null);
      }
    live.current = null;
    push(
      undefined,
      `Every vertex is finished at time ${live.time}. Each vertex's discovery and finish times enclose those of everything below it in the tree.`
    );
    return steps;
  };

  const town = "A-B A-C B-D B-E C-F D-E E-G F-G F-H";
  return {
    colours: {
      active: "Being explored now",
      done: "Finished, or an edge of the search tree",
      ring: "Double circle: found, waiting its turn",
    },
    pseudocode: ({ method }) =>
      method === "bfs"
        ? [
            "dist[start] = 0; add start to the queue",
            "while the queue is not empty:",
            "  u = remove from the front",
            "  for each neighbour v of u:",
            "    if v was already found: skip",
            "    else: dist[v] = dist[u] + 1, add v",
          ]
        : [
            "for each vertex not yet found: visit it",
            "visit(u):",
            "  d[u] = ++time; push u",
            "  for each neighbour v of u:",
            "    if v is new: visit(v), else skip",
            "  f[u] = ++time; pop u",
          ],
    fields: [
      {
        name: "method",
        label: "Search",
        type: "select",
        options: [
          ["bfs", "Breadth-first"],
          ["dfs", "Depth-first"],
        ],
      },
      {
        name: "edges",
        label: "Edges",
        type: "lines",
        rows: 3,
        hint: "Like A-B, separated by spaces. A letter alone adds a vertex with no edges.",
      },
      { name: "start", label: "Start at", type: "text" },
    ],
    presets: [
      { label: "BFS, small graph", raw: { method: "bfs", edges: "A-B A-C B-D C-D D-E", start: "A" } },
      { label: "DFS, same graph", raw: { method: "dfs", edges: "A-B A-C B-D C-D D-E", start: "A" } },
      { label: "BFS, bigger graph", raw: { method: "bfs", edges: town, start: "A" } },
      { label: "DFS, bigger graph", raw: { method: "dfs", edges: town, start: "A" } },
      { label: "BFS, two islands", raw: { method: "bfs", edges: "A-B B-C A-C D-E E-F", start: "B" } },
      { label: "DFS, two islands", raw: { method: "dfs", edges: "A-B B-C A-C D-E E-F", start: "B" } },
    ],
    parseInput,
    generateSteps: (input) => (input.method === "bfs" ? bfs(input) : dfs(input)),
  };
})());
