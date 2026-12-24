/* The NFA with the current set lit, and the DFA growing next to it. */
SubsetConstruction.view = (s) => {
  const { show } = SubsetConstruction;
  const m = s.m;
  const mine = s.nfa === "own";
  const states = {};
  for (const [q, [x, y]] of Object.entries(m.states))
    states[q] = {
      x,
      y,
      accept: m.accept.includes(q),
      tone: Draw.tone({
        active: s.now !== null && s.now.includes(q),
        done: s.target !== null && s.target.includes(q),
      }),
      isNext: s.target !== null && s.target.includes(q),
    };
  const edges = m.edges.map(([u, v, l]) => ({
    u,
    v,
    t: l.split("").join(", "),
    bend: (m.curve || []).includes(u + v) ? (Math.abs(u - v) > 1 ? -48 * Math.abs(u - v) : -30) : 0,
    tone: s.now !== null && s.now.includes(u) && l.includes(s.sym) ? "active" : "",
  }));
  const D = {};
  const merged = {};
  for (const f of s.found) {
    const x = m.place[f][0] + 6;
    const y = m.place[f][1] + 12;
    D["s" + f] = {
      x,
      y,
      t: Object.keys(m.states).length > 3 ? f || "\u2205" : show(f),
      accept: [...f].some((q) => m.accept.includes(q)),
      tone: Draw.tone({ active: f === s.now, done: f === s.target }),
      down: y > 100,
    };
  }
  for (const [u, row] of Object.entries(s.trans))
    for (const [c, v] of Object.entries(row)) {
      const e = (merged[u + ">" + v] ??= {
        u: "s" + u,
        v: "s" + v,
        l: [],
        bend: m.bends[u + ">" + v] || 0,
        tone: "",
      });
      e.l.push(c);
      if (u === s.now && c === s.sym) e.tone = "active";
    }
  const W = Math.max(...Object.values(m.states).map((p) => p[0])) + 40;
  const places = Object.values(m.place);
  const DW = Math.max(...places.map((p) => p[0])) + 50;
  const DH = Math.max(...places.map((p) => p[1])) + ({ ends: 102, eps: 52, own: 80 }[s.nfa] || 104);
  const rows = s.found.map((f) => ({
    k: "r" + f,
    tone: f === s.now ? "active" : "",
    cells: [
      show(f),
      ...[...m.alphabet].map((c) => {
        const t = s.trans[f]?.[c];
        return { t: t === undefined ? "" : show(t), tone: f === s.now && c === s.sym ? "done" : "" };
      }),
    ],
  }));
  return (
    Draw.panel(
      "NFA",
      Draw.svg(
        W,
        mine ? Object.values(m.states)[0][1] * 2 + 8 : 112,
        Draw.machine({ states, edges, start: m.start, k: "n" }),
        { label: "NFA" }
      ),
      { k: "nfa", w: W > 500 ? 2000 : 380 }
    ) +
    Draw.panel("DFA as a table", Draw.table({ cols: ["state", ...m.alphabet], rows }), {
      k: "table",
      w: 260,
    }) +
    Draw.panel(
      "DFA",
      Draw.svg(
        DW,
        DH,
        Draw.machine({
          states: D,
          edges: Object.values(merged).map((e) => ({ ...e, t: e.l.join(", ") })),
          start: "s" + s.found[0],
          r: 30,
          k: "d",
        }),
        { label: "DFA" }
      ),
      { k: "dfa", w: 2000 }
    )
  );
};
