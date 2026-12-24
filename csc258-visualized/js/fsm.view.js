/* The input, the state diagram, and the flip-flops that hold the state. */
Fsm.view = (s) => {
  const m = s.machine;
  const names = Object.keys(m.next);
  const gap = Math.max(82, Math.min(130, 410 / (names.length - 1)));
  const R = gap < 100 ? 23 : 30;
  const at = (q) => [40 + names.indexOf(q) * gap, 130];
  const places = (from, to) => Math.abs(names.indexOf(from) - names.indexOf(to));
  const U = Math.max(28, Math.min(44, 410 / s.bits.length));
  let tape =
    Draw.text({ x: 0, y: 24, t: "Input", cls: "dim" }) + Draw.text({ x: 0, y: 66, t: "Output", cls: "dim" });
  s.bits.forEach((b, j) => {
    tape += Draw.cell({
      k: "i" + j,
      x: 70 + j * U,
      y: 4,
      w: U - 6,
      h: 38,
      t: b,
      tone: Draw.tone({ active: j === s.i, done: j < s.i }),
    });
    tape += Draw.text({
      k: "o" + j,
      x: 67 + (j + 0.5) * U,
      y: 66,
      t: s.outs[j] ?? "",
      anchor: "middle",
      cls: "big",
      tone: s.outs[j] ? "active" : "",
    });
  });
  let e = "";
  let g = "";
  const b = s.i >= 0 && s.i < s.bits.length ? s.bits[s.i] : null;
  for (const [q, to] of Object.entries(m.next)) {
    const [x, y] = at(q);
    [0, 1].forEach((bit) => {
      const t = to[bit];
      const [x2, y2] = at(t);
      const live = s.next && q === s.state && bit === b;
      const tone = live ? "active" : "";
      if (t === q)
        e += `<g data-k="l${q}${bit}" class="edge${live ? " t-active" : ""}"><path class="wire" d="M${
          x - 14
        } ${y - R + 2}C${x - 34} ${y - R - 44} ${x + 34} ${y - R - 44} ${x + 15} ${
          y - R - 3
        }"/><path class="head" d="M${x + 13} ${y - R + 3}l0 -11l9 5z"/><text x="${x}" y="${
          y - R - 46
        }" text-anchor="middle">${bit}</text></g>`;
      else {
        const far = places(q, t) > 1;
        const back = x2 < x;
        e += Draw.edge({
          k: `${q}${bit}`,
          x1: x,
          y1: y,
          x2,
          y2,
          r1: R,
          r2: R + 2,
          arrow: true,
          bend: far ? (back ? -55 * places(q, t) : 60) : Object.values(m.next[t]).includes(q) ? 26 : 0,
          t: bit,
          tone,
        });
      }
    });
  }
  for (const q of names) {
    const [x, y] = at(q);
    g += Draw.node({
      k: q,
      x,
      y,
      r: R,
      t: q,
      ring: m.out.includes(q),
      tone: Draw.tone({ active: q === s.state, done: q === s.next }),
    });
  }
  const furthest = Math.max(
    1,
    ...names.flatMap((q) => m.next[q].filter((t) => t < q).map((t) => places(q, t)))
  );
  const code = (q) => [...m.code[q]];
  let reg = "";
  code(s.state).forEach(
    (c, i) =>
      (reg += Draw.cell({
        k: "ff" + i,
        x: 2 + i * 60,
        y: 4,
        w: 54,
        h: 54,
        t: c,
        cls: "huge",
        tone: s.edge ? "active" : "",
      }))
  );
  return (
    Draw.panel("", Draw.svg(74 + s.bits.length * U, 80, tape, { label: "Input and output" }), {
      k: "tape",
      w: 2000,
    }) +
    Draw.panel("", Draw.svg(80 + (names.length - 1) * gap, 190 + furthest * 30, e + g, { label: m.name }), {
      k: "fsm",
      w: 680,
    }) +
    Draw.panel(
      "What each state remembers",
      Draw.table({
        cols: ["state", "meaning", "output"],
        rows: names.map((q) => ({
          k: "row" + q,
          tone: Draw.tone({ active: q === s.state }),
          cells: [q, m.means[q], m.out.includes(q) ? 1 : 0],
        })),
      }),
      { k: "means" }
    ) +
    Draw.panel("Flip-flops", Draw.svg(4 + m.code.A.length * 60, 62, reg, { label: "State bits" }), {
      k: "reg",
    })
  );
};
