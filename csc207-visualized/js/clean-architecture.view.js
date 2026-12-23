/* Two pictures with one layout: who is running, and who mentions whom. */
CleanArchitecture.view = (s) => {
  const { LAYERS, CLASSES, DEPENDENCIES } = CleanArchitecture;
  const BW = 126, BH = 46, COL = 180, ROW = 64, X0 = 14, Y0 = 44;
  const W = X0 * 2 + COL * 3 + BW + 12, H = Y0 + ROW * 4 + 6;
  const box = (id) => ({ x: X0 + 6 + CLASSES[id].layer * COL, y: Y0 + CLASSES[id].row * ROW });

  /* Join two boxes at facing sides. shift moves the ends, so that arrows
     meeting at one box stay apart. back marks a return, which gets its own lane. */
  const link = (a, b, shift = 0, back = false) => {
    const p = box(a), q = box(b);
    if (p.x === q.x) {
      const down = q.y > p.y, x = p.x + BW / 2 + shift;
      // Skip past a box that sits in between.
      if (Math.abs(q.y - p.y) > ROW) {
        const sx = p.x + BW, out = sx + 16;
        return [[sx, p.y + BH / 2 + 10], [out, p.y + BH / 2 + 10], [out, q.y + BH / 2], [sx, q.y + BH / 2]];
      }
      return [[x, down ? p.y + BH : p.y], [x, down ? q.y : q.y + BH]];
    }
    const right = q.x > p.x, sx = right ? p.x + BW : p.x, ex = right ? q.x : q.x + BW;
    const sy = p.y + BH / 2 + shift, ey = q.y + BH / 2 + shift;
    if (sy === ey) return [[sx, sy], [ex, ey]];
    // Far-apart boxes travel along the gap under the row above the target.
    if (Math.abs(CLASSES[a].layer - CLASSES[b].layer) > 1) {
      const lane = Math.max(p.y, q.y) - (shift ? (back ? 5 : 13) : 9), dir = right ? 1 : -1, t1 = dir * (shift ? 20 : 16), t2 = dir * (shift ? 11 : 16);
      return [[sx, sy], [sx + t1, sy], [sx + t1, lane], [ex - t2, lane], [ex - t2, ey], [ex, ey]];
    }
    const mid = (sx + ex) / 2 + (shift && right ? -12 : 0);
    return [[sx, sy], [mid, sy], [mid, ey], [ex, ey]];
  };

  const frame = (id, tones) => {
    let g = "";
    LAYERS.forEach((name, i) => {
      g += `<rect x="${X0 + i * COL - 4}" y="26" width="${BW + 20}" height="${H - 32}" fill="none" stroke="var(--line)"/>`;
      g += Draw.text({ x: X0 + i * COL + 6 + BW / 2, y: 13, t: name, anchor: "middle", cls: "small" });
    });
    return g;
  };
  const boxes = (tone) =>
    Object.entries(CLASSES).map(([id, c]) => Draw.cell({ k: id, ...box(id), w: BW, h: BH, t: c.name, tone: tone(id), cls: `small${c.iface ? " iface" : ""}` })).join("");

  // Control flow. Offsets spread out the four arrows that meet at the interactor.
  const offset = ([a, b, kind]) => (b === "User" ? -6 : a === "User" ? 6 : b === "DAO" ? 5 : a === "DAO" ? 14 : b === "Interactor" ? -14 : kind === "notify" ? 10 : -4);
  const path = (m) => link(m[0], m[1], offset(m), m[2] === "return");
  const end = s.outcome === "failure" ? "error" : "active";
  let flow = frame("flow");
  const drawn = new Set();
  const same = s.move && s.move.join(">");
  for (const [a, b, kind] of s.trail) {
    const id = [a, b, kind].join(">");
    if (drawn.has(id) || id === same) continue;
    drawn.add(id);
    flow += Draw.wire({ k: id, pts: path([a, b, kind]), arrow: true, tone: "done", dash: kind === "return" });
  }
  if (s.move) flow += Draw.wire({ k: same, pts: path(s.move), arrow: true, tone: "active", dash: s.move[2] === "return" });
  flow += boxes((id) => (id === s.at ? end : CLASSES[id].iface && id !== s.via ? "mute" : ""));

  // Source dependencies. They never change, only which ones matter right now.
  let deps = frame("deps");
  const [from, to] = s.move && s.move[2] !== "return" ? s.move : [];
  const matters = ([a, b]) => (s.via ? b === s.via && (a === from || a === to) : (a === from && b === to) || (a === to && b === from));
  for (const d of DEPENDENCIES) deps += Draw.wire({ k: d.join(">"), pts: link(d[0], d[1]), arrow: true, tone: matters(d) ? "active" : "", dash: d[2] === "implements" });
  const lit = new Set(DEPENDENCIES.filter(matters).flatMap((d) => [d[0], d[1]]));
  deps += boxes((id) => (lit.has(id) ? "active" : ""));

  const opts = (label) => ({ label, min: 0.94 });
  return (
    Draw.panel("Control flow", Draw.svg(W, H, flow, opts("Control flow")), { w: W, k: "flow", note: "dashed arrows are returns" }) +
    Draw.panel("Source dependencies", Draw.svg(W, H, deps, opts("Source dependencies")), { w: W, k: "deps", note: "dashed arrows mean implements, dashed boxes are interfaces" }) +
    Draw.panel("", Draw.facts([["On screen", { t: s.screen, tone: s.outcome === "failure" ? "error" : s.outcome ? "active" : "" }], ["Users in the file", s.users.join(", ") || "none"]]), { w: 2000, k: "facts" })
  );
};
