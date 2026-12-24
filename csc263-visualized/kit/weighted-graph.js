/* Reading and placing a graph whose edges have weights, like "A-B 4, A-C 7". */
const WeightedGraph = (() => {
  /** Two rows of vertices, except for the first and last, which sit at the ends. */
  const inRows = (vertices) => {
    const COLUMN = 128;
    const count = vertices.length;
    const columns = Math.ceil((count - 2) / 2) + 2;
    const at = {};
    vertices.forEach((v, i) => {
      const isEnd = i === 0 || (i === count - 1 && count % 2 === 0);
      at[v] = { x: 40 + Math.ceil(i / 2) * COLUMN, y: isEnd ? 143 : i % 2 ? 44 : 242 };
    });
    return { at, width: (columns - 1) * COLUMN + 80, height: 278 };
  };

  /** Around an oval, so that no edge has to cross a vertex. */
  const inOval = (vertices) => {
    const count = vertices.length;
    const rx = Math.max(230, count * 21);
    const ry = Math.max(165, count * 14);
    const at = {};
    vertices.forEach((v, i) => {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      at[v] = { x: rx + 30 + Math.cos(angle) * rx, y: ry + 38 + Math.sin(angle) * ry };
    });
    return { at, width: 2 * rx + 60, height: 2 * ry + 68 };
  };

  /** Where to draw each vertex: { at: { A: { x, y } }, width, height }. */
  const layout = (vertices) => (vertices.length <= 8 ? inRows(vertices) : inOval(vertices));

  /** Turn the text into { edges: [["A", "B", 4]], vertices: ["A", "B"] }, or { error }. */
  const parse = (text) => {
    const parts = String(text ?? "")
      .toUpperCase()
      .split(/[,\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const edges = [];
    const seen = new Set();
    const vs = new Set();
    for (const p of parts) {
      const m = p.match(/^([A-Z])\s*-\s*([A-Z])\s+(\d{1,3})$/);
      if (!m)
        return {
          error: `Cannot read "${p.slice(0, 16)}". Write edges like A-B 4, with commas between them.`,
        };
      const [u, v] = [m[1], m[2]].sort();
      if (u === v) return { error: `${u}-${v} joins ${u} to itself. Remove it.` };
      if (seen.has(u + v)) return { error: `The edge ${u}-${v} is listed twice.` };
      seen.add(u + v);
      vs.add(u).add(v);
      edges.push([u, v, +m[3]]);
    }
    if (!edges.length) return { error: "Enter at least one edge, such as A-B 4." };
    if (edges.length > 150) return { error: Parse.over(edges.length, 150, "edges") };
    return { edges, vertices: [...vs].sort() };
  };

  /** Back to text. Each edge is { u, v, w }. */
  const text = (edges) => edges.map(({ u, v, w }) => `${u}-${v} ${w}`).join(", ");

  return { layout, parse, text };
})();
