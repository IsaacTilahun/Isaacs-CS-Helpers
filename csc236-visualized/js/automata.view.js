/* The input tape and the state diagram. */
Automata.view = (s) => {
  const m = s.machine;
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

  const middle = Object.values(m.states).reduce((sum, [, y]) => sum + y, 0) / Object.keys(m.states).length;
  const states = Object.fromEntries(
    Object.entries(m.states).map(([q, [x, y]]) => {
      const isOn = s.active.includes(q);
      const accept = m.accept.includes(q);
      const isOver = s.phase === "end";
      const tone = Draw.tone({
        active: isOn && !isOver,
        done: isOn && accept,
        error: isOn && s.verdict === "reject",
        mute: isOn,
      });
      return [q, { x, y, accept, tone, down: y > middle + 20 }];
    })
  );
  const edges = m.edges.map(([u, v, symbols, bend], i) => ({
    u,
    v,
    bend,
    t: [...symbols].join(", "),
    tone: s.used.includes(i) ? "active" : "",
  }));
  const [W, H] = Object.keys(m.states).length > 3 && m.name.startsWith("Your") ? [540, 390] : [480, 270];
  return (
    Draw.panel(
      "",
      Draw.svg(Math.max(120, n * CW + 6), 42, tape, { label: `Input ${s.text || "empty"}`, min: 0.7 }),
      { w: Math.max(200, n * CW + 6), k: "tape" }
    ) +
    `<div class="row" data-k="machine">` +
    Draw.panel("", Draw.svg(W, H, Draw.machine({ states, edges, start: m.start }), { label: m.name }), {
      w: W,
      k: "diagram",
    }) +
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
