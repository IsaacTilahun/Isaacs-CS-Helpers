/* The string split into x, y and z above the machine. */
PumpingLemma.view = (s) => {
  const m = PumpingLemma.MACHINES[s.machine];
  const n = s.text.length;
  const B = Math.min(40, 700 / n);
  let t = "";
  [...s.text].forEach((c, i) => {
    const y = s.split && i >= s.split[0] && i < s.split[1];
    t += Draw.cell({
      k: "c" + i,
      x: 2 + i * B,
      y: 4,
      w: B,
      h: 42,
      t: c,
      cls: "mono",
      tone: Draw.tone({ active: y, done: i < s.read }),
    });
  });
  if (s.split) {
    const [i, j] = s.split;
    const lab = (a, b, w) =>
      b > a
        ? Draw.text({
            k: "l" + w,
            x: 2 + ((a + b) / 2) * B,
            y: 62,
            t: w,
            anchor: "middle",
            cls: "big mono",
            tone: w === "y" ? "active" : "",
          })
        : "";
    t += lab(0, i, "x") + lab(i, j, "y") + lab(j, n, "z");
  }
  const states = {};
  const merged = {};
  for (const [q, [x, y]] of Object.entries(m.states))
    states[q] = {
      x,
      y,
      accept: m.accept.includes(q),
      down: q === "dead" && s.machine === "any",
      tone: q === s.at ? (s.wrong ? "error" : "active") : s.seen.includes(q) && !s.split ? "done" : "",
    };
  for (const [u, [a, b]] of Object.entries(m.to))
    for (const [c, v] of [
      ["a", a],
      ["b", b],
    ])
      (merged[u + ">" + v] ??= { u, v, l: [], bend: (m.bends || {})[u + ">" + v] || 0 }).l.push(c);
  const W = Math.max(...Object.values(m.states).map((p) => p[0])) + 50;
  const H = Math.max(...Object.values(m.states).map((p) => p[1])) + (s.machine === "any" ? 86 : 84);
  const word = s.verdict ? `${s.verdict}, ${s.wrong ? "which is wrong" : "which is right"}` : "";
  return (
    Draw.panel("", Draw.svg(n * B + 4, 74, t, { label: "Input" }), { k: "text", w: 2000 }) +
    Draw.pic(
      W,
      H,
      Draw.machine({
        states,
        edges: Object.values(merged).map((e) => ({ ...e, t: e.l.join(", ") })),
        start: m.start,
      }),
      "Machine",
      0.66
    ) +
    (word
      ? Draw.panel("Result", Draw.chips([{ k: "v", t: word, tone: s.wrong ? "error" : "done" }]), {
          k: "verdict",
        })
      : "")
  );
};
