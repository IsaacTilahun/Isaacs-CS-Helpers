/* What you can press, click and drag in this topic. Options: kit/player.js. */
VertexCover.live = (() => {
  const text = (edges) => edges.map((e) => e.join("-")).join(" ");
  const flip = (raw, s, u, v) => { const id = [u, v].sort().join(""), had = s.edges.some((e) => e.join("") === id); return { ...raw, edges: text(had ? s.edges.filter((e) => e.join("") !== id) : [...s.edges, [...id]]) }; };
  return {
    buttons: [
      { t: "Add a vertex", then: "end", do: (raw, { s }) => { const v = [..."ABCDEFGHI"].find((x) => !s.vertices.includes(x)); return v ? { ...raw, edges: text([...s.edges, [Live.one(s.vertices), v]]) } : "Nine vertices is all that fits here."; } },
      { t: "Run the rule", then: "start", do: (raw) => ({ ...raw }) },
    ],
    link: { on: /^a([A-Z])$/, then: "end", do: (raw, { a, b, s }) => flip(raw, s, a[1], b[1]) },
    hits: [{ on: /^a([A-Z])([A-Z])$/, says: "Remove this edge", then: "end", do: (raw, { m, s }) => flip(raw, s, m[1], m[2]) }],
    tip: "Drag between two vertices to add an edge. Click an edge to remove it.",
  };
})();
