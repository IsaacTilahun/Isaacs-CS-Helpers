/* The input tape and the state diagram. */
Automata.view = (s) => {
  const m = Automata.MACHINES[s.machine];
  const R = 25;
  let tape = "";
  const n = Math.max(1, s.text.length);
  const CW = 32;
  [...s.text].forEach((c, i) => {
    tape += Draw.cell({
      k: "t" + i,
      x: 2 + i * CW,
      y: 2,
      w: CW,
      h: 36,
      t: c,
      tone: s.phase !== "end" && i === s.pos - 1 ? "active" : i >= s.pos ? "" : "mute",
    });
  });
  if (!s.text) tape = Draw.text({ x: 4, y: 20, t: `${Automata.EPS} (empty string)`, cls: "dim" });

  let g = "";
  const [sx, sy] = m.states[m.start];
  g += Draw.edge({ k: "start", x1: sx - 66, y1: sy, x2: sx, y2: sy, r2: R + 2, arrow: true });
  m.edges.forEach(([u, v, syms, bend], i) => {
    const [x1, y1] = m.states[u];
    const [x2, y2] = m.states[v];
    const tone = s.used.includes(i) ? "active" : "";
    const label = [...syms].join(", ");
    if (u === v) {
      const y = y1 - R;
      g += `<g data-k="edge${i}" class="edge${tone ? " t-active" : ""}"><path class="wire" d="M${x1 - 12} ${
        y + 3
      }C${x1 - 34} ${y - 40} ${x1 + 34} ${y - 40} ${x1 + 14} ${y - 4}"/><path class="head" d="M${x1 + 11} ${
        y + 4
      }L${x1 + 11} ${y - 7}L${x1 + 20} ${y - 3}Z"/><text x="${x1}" y="${
        y - 38
      }" dy=".35em" text-anchor="middle">${label}</text></g>`;
    } else {
      // Put the label on the outside of the curve.
      const len = Math.hypot(x2 - x1, y2 - y1);
      const b = bend || 0;
      const lift = b / 2 + (b >= 0 ? 12 : -12);
      const lx = (x1 + x2) / 2 - ((y2 - y1) / len) * lift;
      const ly = (y1 + y2) / 2 + ((x2 - x1) / len) * lift;
      const up = b === 0 ? -24 : 0;
      g += Draw.edge({ k: "edge" + i, x1, y1, x2, y2, r1: R, r2: R + 2, bend: b, arrow: true, tone });
      g += Draw.text({ k: "lab" + i, x: lx, y: ly + up, t: label, anchor: "middle", cls: "mono", tone });
    }
  });
  for (const [q, [x, y]] of Object.entries(m.states)) {
    const on = s.active.includes(q);
    const ok = m.accept.includes(q);
    const isEnd = s.phase === "end";
    const tone = Draw.tone({
      active: on && !isEnd,
      done: on && ok,
      error: on && s.verdict === "reject",
      mute: on,
    });
    g += Draw.node({ k: "q" + q, x, y, r: R, t: q, ring: ok, tone });
  }
  return (
    Draw.panel(
      "",
      Draw.svg(Math.max(120, n * CW + 6), 42, tape, { label: `Input ${s.text || "empty"}`, min: 0.7 }),
      { w: Math.max(200, n * CW + 6), k: "tape" }
    ) +
    `<div class="row" data-k="machine">` +
    Draw.panel("", Draw.svg(480, 250, g, { label: m.name }), { w: 480, k: "diagram" }) +
    Draw.panel(
      "",
      Draw.facts([
        ["Active states", s.active.length ? `{${s.active.join(", ")}}` : "none"],
        ["Result", s.verdict ? { t: s.verdict, tone: s.verdict === "accept" ? "done" : "error" } : "\u2013"],
      ]),
      { k: "facts" }
    ) +
    `</div>`
  );
};
