/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
GraphSearch.live = (() => {
  const text = (vs, es) =>
    [...es.map((e) => e.join("-")), ...vs.filter((v) => !es.some((e) => e.includes(v)))].join(" ");
  const flip = (raw, s, u, v) => {
    const id = [u, v].sort().join("");
    const had = s.edges.some((e) => e.join("") === id);
    return {
      ...raw,
      edges: text(s.vertices, had ? s.edges.filter((e) => e.join("") !== id) : [...s.edges, [...id]]),
    };
  };
  return {
    picks: ["method"],
    buttons: [
      {
        t: "Add a vertex",
        then: "end",
        do: (raw, { s }) => {
          const v = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((x) => !s.vertices.includes(x));
          return v ? { ...raw, edges: `${raw.edges} ${v}` } : "All 26 letters are in use.";
        },
      },
    ],
    hits: [
      {
        on: /^([A-Z])$/,
        only: "g",
        says: "Start here",
        then: "start",
        do: (raw, { m }) => ({ ...raw, start: m[1] }),
      },
      {
        on: /^([A-Z])([A-Z])$/,
        only: "g",
        says: "Remove this edge",
        then: "end",
        do: (raw, { m, s }) => flip(raw, s, m[1], m[2]),
      },
    ],
    link: { on: /^([A-Z])$/, only: "g", then: "end", do: (raw, { a, b, s }) => flip(raw, s, a[1], b[1]) },
    tip: "Click a vertex to start there. Drag between two to add an edge. Click an edge to remove it.",
  };
})();
