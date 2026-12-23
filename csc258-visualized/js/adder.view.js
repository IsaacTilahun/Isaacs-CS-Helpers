/* Gate-level full adder, or four of them chained together. */
Adder.view = (s) => {
  const bitCell = (k, x, y, v, name, { tone = "", set = "", nameAt = "left" } = {}) => {
    const box = Draw.cell({ k, x: x - 17, y: y - 17, w: 34, h: 34, t: v === null ? "?" : v, tone });
    const label = nameAt === "left" ? Draw.text({ x: x - 24, y, t: name, anchor: "end" }) : nameAt === "right" ? Draw.text({ x: x + 24, y, t: name }) : Draw.text({ x, y: nameAt === "top" ? y - 28 : y + 30, t: name, anchor: "middle" });
    return label + (set ? box.replace("<g ", `<g data-set="${set}" role="button" tabindex="0" aria-label="Flip ${name}, now ${v}" `) : box);
  };

  if (s.mode === "ripple") {
    const W = 640, X = (i) => 540 - i * 138, bit = (n, i) => (n >> i) & 1;
    let g = "";
    for (let i = 0; i < 4; i++) {
      const now = s.at === i, ready = s.s[i] !== null, x = X(i);
      const t = (v) => (now ? "active" : ready && v ? "done" : "");
      g += Draw.wire({ k: "wx" + i, pts: [[x - 24, 62], [x - 24, 100]], arrow: true, tone: t(bit(s.x, i)) });
      g += Draw.wire({ k: "wy" + i, pts: [[x + 24, 62], [x + 24, 100]], arrow: true, tone: t(bit(s.y, i)) });
      g += Draw.wire({ k: "ws" + i, pts: [[x, 160], [x, 198]], arrow: true, dash: !ready, tone: now ? "active" : s.s[i] ? "done" : "" });
      // Carry into this adder comes from the right.
      const c = s.c[i], cNow = s.at !== null && s.at + 1 === i;
      const from = i === 0 ? 606 : X(i - 1) - 48;
      g += Draw.wire({ k: "wc" + i, pts: [[from, 130], [x + 48, 130]], arrow: true, dash: c === null, tone: cNow ? "active" : c ? "done" : "" });
      g += Draw.text({ k: "c" + i, x: (from + x + 48) / 2, y: 114, t: c === null ? "?" : c, anchor: "middle", cls: "mono", tone: cNow ? "active" : c ? "done" : "" });
      g += bitCell("x" + i, x - 24, 44, bit(s.x, i), `X${i}`, { nameAt: "top", tone: bit(s.x, i) ? "done" : "" }) + bitCell("y" + i, x + 24, 44, bit(s.y, i), `Y${i}`, { nameAt: "top", tone: bit(s.y, i) ? "done" : "" });
      g += Draw.cell({ k: "fa" + i, x: x - 48, y: 100, w: 96, h: 60, t: ["full adder", `bit ${i}`], tone: now ? "active" : "", cls: "small prose" });
      g += bitCell("s" + i, x, 216, s.s[i], `S${i}`, { nameAt: "bottom", tone: now ? "active" : s.s[i] ? "done" : "" });
    }
    const last = s.c[4], hot = s.at === 3;
    g += Draw.wire({ k: "wc4", pts: [[X(3) - 48, 130], [40, 130], [40, 198]], arrow: true, dash: last === null, tone: hot ? "active" : last ? "done" : "" });
    g += bitCell("s4", 40, 216, last, "Carry out", { nameAt: "bottom", tone: hot ? "active" : last ? "done" : "" });
    return Draw.panel("Ripple-carry adder", Draw.svg(W, 262, g, { label: "Four full adders in a chain" }), { w: W, note: "carries move from right to left" });
  }

  const { v } = s;
  const fresh = (n) => s.fresh.includes(n);
  const w = (k, net, pts, arrow = true) => Draw.wire({ k, pts, arrow, dash: v[net] === null, tone: fresh(net) ? "active" : v[net] ? "done" : "" });
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--ink)"/>`;
  const SHAPE = {
    and: "M0 0H28A22 22 0 0 1 28 44H0Z",
    or: "M0 0H16Q40 2 54 22Q40 42 16 44H0Q14 22 0 0Z",
    xor: "M8 0H20Q42 2 54 22Q42 42 20 44H8Q22 22 8 0Z",
  };
  const gate = (id, type, x, y) => {
    const on = s.gate === id;
    return (
      `<g data-k="${id}" style="transform:translate(${x}px,${y}px)"><path d="${SHAPE[type]}" fill="${on ? "var(--active)" : "var(--cell)"}" stroke="${on ? "var(--active-line)" : "var(--ink-2)"}" stroke-width="${on ? 3 : 1.75}"/>` +
      (type === "xor" ? `<path d="M0 0Q14 22 0 44" fill="none" stroke="${on ? "var(--active-line)" : "var(--ink-2)"}" stroke-width="${on ? 3 : 1.75}"/>` : "") +
      `</g>` + Draw.text({ x: x + 27, y: y - 11, t: type.toUpperCase(), anchor: "middle", cls: "dim" })
    );
  };
  const val = (net, x, y, name) => (v[net] === null ? "" : Draw.text({ k: "v" + net, x, y, t: `${name}${v[net]}`, cls: "mono", tone: fresh(net) ? "active" : v[net] ? "done" : "", anchor: "middle" }));

  let g = "";
  g += w("a1", "a", [[97, 44], [150, 44], [150, 62], [196, 62]]) + w("a2", "a", [[132, 44], [132, 236], [316, 236]]);
  g += w("b1", "b", [[97, 104], [166, 104], [166, 86], [196, 86]]) + w("b2", "b", [[114, 104], [114, 260], [316, 260]]);
  g += w("c1", "cin", [[97, 188], [316, 188]]) + w("c2", "cin", [[290, 188], [290, 98], [410, 98]]);
  g += w("p1", "p", [[244, 74], [410, 74]]) + w("p2", "p", [[272, 74], [272, 164], [316, 164]]);
  g += w("g1", "g", [[366, 248], [420, 248], [420, 224], [460, 224]]) + w("h1", "h", [[366, 176], [420, 176], [420, 200], [460, 200]]);
  g += w("s1", "s", [[458, 86], [556, 86]]) + w("o1", "cout", [[508, 212], [556, 212]]);
  g += dot(132, 44) + dot(114, 104) + dot(290, 188) + dot(272, 74);
  g += gate("xor1", "xor", 190, 52) + gate("xor2", "xor", 404, 64) + gate("and2", "and", 316, 154) + gate("and1", "and", 316, 226) + gate("or", "or", 454, 190);
  g += val("p", 336, 60, "P = ") + val("h", 394, 162, "") + val("g", 394, 262, "");
  const flip = (n) => (v[n] ? 0 : 1);
  const input = (n, y, name) => bitCell("in" + n, 80, y, v[n], name, { tone: fresh(n) ? "active" : v[n] ? "done" : "", set: `${n}=${flip(n)}` });
  g += input("a", 44, "A") + input("b", 104, "B") + input("cin", 188, "Carry");
  g += bitCell("outs", 574, 86, v.s, "Sum", { nameAt: "right", tone: fresh("s") ? "active" : v.s ? "done" : "" }) + bitCell("outc", 574, 212, v.cout, "Carry", { nameAt: "right", tone: fresh("cout") ? "active" : v.cout ? "done" : "" });
  return Draw.panel("Full adder", Draw.svg(644, 286, g, { label: "Full adder circuit" }).replace('role="img"', 'role="group"'), { w: 644, note: "click an input to flip it" });
};
