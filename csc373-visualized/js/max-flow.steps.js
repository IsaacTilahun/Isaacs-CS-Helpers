/* Ford-Fulkerson with breadth-first augmenting paths, ending in a min cut. */
const MaxFlow = (VISUALIZATIONS.MaxFlow = (() => {
  const parseInput = (raw) => {
    const lines = String(raw.edges ?? "")
      .split(/[\n;]+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one edge, for example: s a 4" };
    if (lines.length > 100) return { ok: false, error: Parse.over(lines.length, 100, "edges") };
    const edges = [];
    const seen = new Set();
    const names = new Set(["s", "t"]);
    for (const l of lines) {
      const m = l.match(/^([a-z])[\s,]+([a-z])[\s,]+(\d+)$/i);
      if (!m)
        return { ok: false, error: `"${l}" should be two one-letter vertices and a capacity, like: s a 4` };
      const [u, v, cap] = [m[1].toLowerCase(), m[2].toLowerCase(), +m[3]];
      if (u === v) return { ok: false, error: `The edge from ${u} to itself can never help. Remove it.` };
      if (cap < 1 || cap > 999)
        return { ok: false, error: `Capacities go from 1 to 999, but "${l}" has ${cap}.` };
      if (seen.has(u + v)) return { ok: false, error: `The edge from ${u} to ${v} is listed twice.` };
      if (seen.has(v + u))
        return {
          ok: false,
          error: `${u} and ${v} have edges in both directions. This page allows one direction per pair.`,
        };
      if (v === "s" || u === "t")
        return { ok: false, error: `Edges cannot go into s or out of t, so "${l}" is not allowed.` };
      seen.add(u + v);
      names.add(u).add(v);
      edges.push({ u, v, cap });
    }
    return { ok: true, input: { edges, vertices: order([...names]) } };
  };

  // t first, so a path that can finish does.
  const order = (list) => list.sort((a, b) => (b === "t") - (a === "t") || (a < b ? -1 : 1));

  /* Columns by distance from s, ignoring direction for stranded vertices. */
  const layout = (vertices, edges) => {
    const col = { s: 0 };
    let frontier = ["s"];
    const spread = (either) => {
      while (frontier.length) {
        const next = [];
        for (const u of frontier)
          for (const e of edges) {
            const v = e.u === u ? e.v : either && e.v === u ? e.u : null;
            if (v && col[v] === undefined) (col[v] = col[u] + 1), next.push(v);
          }
        frontier = next;
      }
    };
    spread(false);
    frontier = Object.keys(col);
    spread(true);
    for (const v of vertices) if (col[v] === undefined) col[v] = 1;
    const inner = vertices.filter((v) => v !== "s" && v !== "t");
    const last = Math.max(0, ...inner.map((v) => col[v])) + 1;
    col.t = last;
    const pos = { s: { col: 0, row: 0, of: 1 }, t: { col: last, row: 0, of: 1 } };
    for (let c = 1; c < last; c++) {
      const here = inner.filter((v) => col[v] === c);
      here.forEach((v, i) => (pos[v] = { col: c, row: i, of: here.length }));
    }
    return { cols: last + 1, pos };
  };

  const residualOf = (edges, flow) =>
    edges.flatMap((e, i) => [
      ...(flow[i] < e.cap ? [{ u: e.u, v: e.v, room: e.cap - flow[i], edge: i, back: false }] : []),
      ...(flow[i] > 0 ? [{ u: e.v, v: e.u, room: flow[i], edge: i, back: true }] : []),
    ]);

  const search = (vertices, residual) => {
    const via = { s: null };
    const queue = ["s"];
    while (queue.length) {
      const u = queue.shift();
      for (const v of vertices) {
        const r = residual.find((x) => x.u === u && x.v === v);
        if (r && via[v] === undefined) (via[v] = r), queue.push(v);
      }
    }
    if (via.t === undefined) return { path: null, reached: Object.keys(via) };
    const path = [];
    for (let v = "t"; v !== "s"; v = via[v].u) path.unshift(via[v]);
    return { path, reached: Object.keys(via) };
  };

  const generateSteps = ({ edges, vertices }) => {
    const flow = edges.map(() => 0);
    const steps = [];
    const plan = layout(vertices, edges);
    let value = 0;
    const push = (phase, codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          phase,
          vertices,
          edges,
          plan,
          value,
          flow: flow.slice(),
          residual: residualOf(edges, flow),
          path: null,
          bottleneck: null,
          reached: null,
          cut: null,
          ...more,
        },
      });

    push(
      "start",
      1,
      "Start with no flow at all. The residual graph on the right is a copy of the network, since every edge still has all its room."
    );
    for (;;) {
      const { path, reached } = search(vertices, residualOf(edges, flow));
      if (!path) {
        push(
          "stuck",
          7,
          `No path from s to t is left in the residual graph. From s you can still reach ${
            reached.length > 1 ? "only " + Draw.some(reached) : "nothing but s itself"
          }.`,
          { reached }
        );
        const cut = edges
          .map((e, i) => (reached.includes(e.u) && !reached.includes(e.v) ? i : -1))
          .filter((i) => i >= 0);
        const cap = cut.reduce((t, i) => t + edges[i].cap, 0);
        push(
          "end",
          7,
          cut.length
            ? `The edges leaving that group are all full: ${Draw.some(
                cut.map((i) => `${edges[i].u} to ${edges[i].v}`),
                5
              )}. Their capacity is ${cap}, equal to the flow, so ${value} is the maximum.`
            : "Nothing connects s to t, so the maximum flow is 0.",
          { reached, cut }
        );
        return steps;
      }
      const names = Draw.some(["s", ...path.map((r) => r.v)], 8, " to ");
      const back = path.filter((r) => r.back);
      push(
        "path",
        2,
        `Breadth-first search finds ${names}.${
          back.length
            ? ` It goes backwards along the edge from ${back[0].v} to ${back[0].u}, which already carries flow.`
            : " Every edge on it has room."
        }`,
        { path }
      );
      const b = Math.min(...path.map((r) => r.room));
      const tight = path.find((r) => r.room === b);
      push(
        "bottleneck",
        3,
        `The least room on this path is ${b}, from ${tight.u} to ${tight.v}. That is how much more can be pushed.`,
        { path, bottleneck: b }
      );
      for (const r of path) flow[r.edge] += r.back ? -b : b;
      value += b;
      push(
        "augment",
        back.length ? 6 : 5,
        back.length
          ? `Push ${b}. Forward edges gain ${b}, and the edge from ${back[0].v} to ${back[0].u} gives ${b} back, so that flow takes another route. The total is now ${value}.`
          : `Push ${b} along the path. The total flow is now ${value}, and the residual graph gains edges pointing back. They show how much could be sent back later.`,
        { path, bottleneck: b }
      );
    }
  };

  return {
    colours: {
      active: "On the current path",
      done: "Carrying flow, or on the side of s",
      error: "Crosses the minimum cut",
    },
    pseudocode: [
      "flow = 0 on every edge",
      "while BFS finds a path s to t in the residual graph:",
      "  b = least room on the path",
      "  for each edge on the path:",
      "    forward: flow = flow + b",
      "    backward: flow = flow - b",
      "S = reachable from s; the cut is the edges leaving S",
    ],
    fields: [
      {
        name: "edges",
        label: "Edges",
        type: "lines",
        rows: 8,
        hint: "One per line: from, to, capacity. Start at s and end at t.",
      },
    ],
    presets: [
      { label: "Two routes", raw: { edges: "s a 9\ns b 5\na c 4\na d 3\nb d 6\nc t 5\nd t 7" } },
      { label: "Taking flow back", raw: { edges: "s a 3\ns b 3\na d 3\nb d 3\nd t 3\na c 3\nc e 3\ne t 3" } },
      {
        label: "One narrow bridge",
        raw: { edges: "s a 9\ns b 8\na c 7\nb c 6\nc d 2\nd e 9\nd f 5\ne t 9\nf t 4" },
      },
      { label: "No way through", raw: { edges: "s a 4\na b 3\nc t 5" } },
    ],
    parseInput,
    generateSteps,
    residualOf,
  };
})());
