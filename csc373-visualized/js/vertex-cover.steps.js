/* The matching-based 2-approximation, compared with the true best. */
const VertexCover = (VISUALIZATIONS.VertexCover = (() => {
  /* The busiest vertex is in the cover, or else all of its neighbours are. Try both, and give up on anything no better than the best so far. */
  const smallest = (vertices, edges) => {
    let best = vertices;
    const search = (left, picked) => {
      if (picked.length >= best.length) return;
      if (!left.length) return void (best = picked);
      const degree = (v) => left.filter((e) => e.includes(v)).length;
      const busy = vertices.reduce((a, b) => (degree(b) > degree(a) ? b : a));
      const near = left.filter((e) => e.includes(busy)).map(([u, v]) => (u === busy ? v : u));
      const without = (taken) => left.filter((e) => !e.some((v) => taken.includes(v)));
      search(without([busy]), [...picked, busy]);
      search(without(near), [...picked, ...near]);
    };
    search(edges, []);
    return [...best].sort();
  };
  return {
    colours: { active: "In the cover", done: "Covered (thick: both ends were taken)" },
    pseudocode: [
      "cover = {}",
      "for each edge u-v:",
      "  if neither end is in the cover:",
      "    add both u and v",
      "return cover",
    ],
    fields: [{ name: "edges", label: "Edges", type: "text", hint: "Like A-B, separated by spaces." }],
    presets: [
      { label: "A small network", raw: { edges: "A-B A-C B-D C-D C-E D-F E-F E-G" } },
      { label: "A star, the worst case", raw: { edges: "A-B A-C A-D A-E A-F" } },
      { label: "A triangle", raw: { edges: "A-B B-C A-C" } },
    ],
    parseInput(raw) {
      const seen = new Set();
      const vs = new Set();
      for (const p of String(raw.edges ?? "")
        .toUpperCase()
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)) {
        const m = p.match(/^([A-Z])-([A-Z])$/);
        if (!m) return { ok: false, error: `Cannot read "${p.slice(0, 10)}". Write edges like A-B.` };
        const [u, v] = [m[1], m[2]].sort();
        if (u === v) return { ok: false, error: `${p} joins ${u} to itself. Remove it.` };
        seen.add(u + v);
        vs.add(u).add(v);
      }
      if (!seen.size) return { ok: false, error: "Enter at least one edge, such as A-B." };
      return seen.size > 100
        ? { ok: false, error: Parse.over(seen.size, 100, "edges") }
        : { ok: true, input: { edges: [...seen].sort().map((e) => [...e]), vertices: [...vs].sort() } };
    },
    generateSteps({ edges, vertices }) {
      const cover = [];
      const chosen = [];
      const seen = [];
      let look = null;
      let best = null;
      const { steps, say } = Track(() => ({ edges, vertices, cover, chosen, seen, look, best }));
      say(
        "Pick vertices so that every edge has at least one end picked. Finding the fewest is hard, so use a simple rule.",
        {},
        1
      );
      for (const [u, v] of edges) {
        look = u + v;
        const has = [u, v].filter((x) => cover.includes(x));
        if (has.length) say(`${u}-${v} is covered already, by ${has.join(" and ")}. Move on.`, {}, 3);
        else {
          chosen.push(look);
          cover.push(u, v);
          say(`${u}-${v} is not covered. Take both ${u} and ${v}.`, {}, 4);
        }
        seen.push(look);
      }
      look = null;
      const k = chosen.length;
      say(
        `Every edge is covered, using ${cover.length} vertices. The ${
          k > 1
            ? `${k} thick edges share no ends, so any cover needs at least ${k}`
            : "thick edge needs at least 1 vertex in any cover"
        }.`,
        { bound: true },
        5
      );
      best = smallest(vertices, edges);
      say(
        `Trying every set shows that the fewest is ${best.length}: ${Draw.some(best)}. We used ${
          cover.length
        }, ${
          cover.length === 2 * best.length
            ? "exactly twice as many. It never gets worse than that"
            : cover.length === best.length
            ? "which is the same"
            : "which is less than twice as many"
        }.`
      );
      return steps;
    },
  };
})());
