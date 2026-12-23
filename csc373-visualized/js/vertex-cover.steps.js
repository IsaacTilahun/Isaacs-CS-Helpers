/* The matching-based 2-approximation, compared with the true best. */
const VertexCover = (VISUALIZATIONS.VertexCover = (() => {
  const smallest = (vs, es) => { let best = vs; for (let m = 0; m < 1 << vs.length; m++) { const p = vs.filter((_, i) => m & (1 << i)); if (p.length < best.length && es.every(([u, v]) => p.includes(u) || p.includes(v))) best = p; } return best; };
  return {
    id: "vertex-cover",
    pseudocode: ["cover = {}", "for each edge u-v:", "  if neither end is in the cover:", "    add both u and v", "return cover"],
    fields: [{ name: "edges", label: "Edges", type: "text", hint: "Like A-B, separated by spaces. Up to 9 vertices and 14 edges." }],
    presets: [
      { label: "A small network", raw: { edges: "A-B A-C B-D C-D C-E D-F E-F E-G" } },
      { label: "A star, the worst case", raw: { edges: "A-B A-C A-D A-E A-F" } },
      { label: "A triangle", raw: { edges: "A-B B-C A-C" } },
    ],
    parseInput(raw) {
      const seen = new Set(), vs = new Set();
      for (const p of String(raw.edges ?? "").toUpperCase().trim().split(/[\s,]+/).filter(Boolean)) {
        const m = p.match(/^([A-Z])-([A-Z])$/);
        if (!m) return { ok: false, error: `Cannot read "${p.slice(0, 10)}". Write edges like A-B.` };
        const [u, v] = [m[1], m[2]].sort();
        if (u === v) return { ok: false, error: `${p} joins ${u} to itself. Remove it.` };
        seen.add(u + v);
        vs.add(u).add(v);
      }
      return seen.size && seen.size <= 14 && vs.size <= 9 ? { ok: true, input: { edges: [...seen].sort().map((e) => [...e]), vertices: [...vs].sort() } } : { ok: false, error: "Use 1 to 14 edges and at most 9 vertices." };
    },
    generateSteps({ edges, vertices }) {
      const cover = [], chosen = [], seen = [];
      let look = null, best = null;
      const { steps, say } = Track(() => ({ edges, vertices, cover, chosen, seen, look, best }));
      say("Pick vertices so that every edge has at least one end picked. Finding the fewest is hard, so use a simple rule.", {}, 1);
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
      say(`Every edge is covered, using ${cover.length} vertices. The ${k > 1 ? `${k} thick edges share no ends, so any cover needs at least ${k}` : "thick edge needs at least 1 vertex in any cover"}.`, { bound: true }, 5);
      best = smallest(vertices, edges);
      say(`Trying every set shows that the fewest is ${best.length}: ${best.join(", ")}. We used ${cover.length}, ${cover.length === 2 * best.length ? "exactly twice as many. It never gets worse than that" : cover.length === best.length ? "which is the same" : "which is less than twice as many"}.`);
      return steps;
    },
  };
})());
