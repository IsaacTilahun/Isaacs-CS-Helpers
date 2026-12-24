/* Stack frames on the left, heap blocks on the right, arrows for pointers. */
Pointers.view = (s) => {
  const { hex } = Pointers;
  const RH = 32;
  const SX = 122;
  const CW = 100;
  const HX = 356;
  const W = 536;
  const spot = {}; // address -> {x, y, side}
  const tone = (c, base = "") =>
    s.bad.includes(c.addr) ? "error" : s.active.includes(c.addr) ? "active" : base;
  const show = (c) => (c.value === null ? "?" : c.type === "ptr" ? hex(c.value) : c.value);
  let g = "";
  let y = 26;

  g += Draw.text({ x: 4, y: 10, t: "Stack", cls: "big" });
  for (const [i, f] of s.frames.entries()) {
    g += Draw.text({ k: "f" + i, x: 4, y: y + 12, t: `${f.name}'s frame`, cls: "dim" });
    y += 26;
    if (!f.cells.length) {
      g += Draw.text({ k: "none" + i, x: SX, y: y + 6, t: "no local variables", cls: "dim" });
      y += 22;
    }
    for (const c of f.cells) {
      spot[c.addr] = { x: SX + CW, y: y + RH / 2, stack: true };
      g += Draw.text({ k: "a" + c.addr, x: 4, y: y + RH / 2, t: hex(c.addr), cls: "dim mono" });
      g += Draw.text({
        k: "n" + c.addr,
        x: SX - 8,
        y: y + RH / 2,
        t: c.name === "(unused)" ? "" : c.name,
        anchor: "end",
        cls: "mono",
      });
      g += Draw.cell({
        k: "c" + c.addr,
        x: SX,
        y,
        w: CW,
        h: RH,
        t: c.name === "(unused)" ? "" : show(c),
        tone: c.name === "(unused)" ? "mute" : tone(c),
      });
      y += RH;
    }
    y += 12;
  }
  if (!s.frames.length)
    g += Draw.text({ k: "nostack", x: 4, y: 40, t: "empty: the program has finished", cls: "dim" });
  if (s.ghost !== null) {
    y += 14;
    spot[s.ghost] = { x: SX + CW, y: y + RH / 2, stack: true };
    g += Draw.text({ k: "ga", x: 4, y: y + RH / 2, t: hex(s.ghost), cls: "dim mono" });
    g += Draw.cell({ k: "ghost", x: SX, y, w: CW, h: RH, t: "gone", tone: "error" });
    y += RH;
  }

  let hy = 26;
  g += Draw.text({ x: HX, y: 10, t: "Heap", cls: "big" });
  if (!s.heap.length) g += Draw.text({ k: "noheap", x: HX, y: 40, t: "nothing allocated", cls: "dim" });
  for (const b of s.heap) {
    const word = { live: "in use", freed: "freed", leaked: "leaked" }[b.status];
    g += Draw.text({
      k: "b" + b.addr,
      x: HX,
      y: hy + 12,
      t: word,
      tone: b.status === "leaked" ? "error" : "",
      cls: b.status === "leaked" ? "" : "dim",
    });
    hy += 26;
    for (const c of b.cells) {
      spot[c.addr] = { x: HX, y: hy + RH / 2 };
      g += Draw.cell({
        k: "h" + c.addr,
        x: HX,
        y: hy,
        w: CW,
        h: RH,
        t: show(c),
        tone: tone(c, { live: "done", freed: "mute", leaked: "error" }[b.status]),
      });
      g += Draw.text({ k: "ha" + c.addr, x: HX + CW + 8, y: hy + RH / 2, t: hex(c.addr), cls: "dim mono" });
      hy += RH;
    }
    hy += 14;
  }

  let lane = 0;
  for (const c of s.frames.flatMap((f) => f.cells)) {
    if (c.type !== "ptr" || !c.value || !spot[c.value]) continue;
    const from = spot[c.addr];
    const to = spot[c.value];
    const t = Draw.tone({
      error: s.bad.includes(c.addr),
      active: s.active.includes(c.addr) || s.active.includes(c.value),
    });
    if (to.stack) {
      const x = from.x + 26 + 14 * lane++;
      g += Draw.wire({
        k: "p" + c.addr,
        arrow: true,
        tone: t,
        pts: [
          [from.x, from.y],
          [x, from.y],
          [x, to.y],
          [to.x, to.y],
        ],
      });
    } else
      g += Draw.edge({ k: "p" + c.addr, arrow: true, tone: t, x1: from.x, y1: from.y, x2: to.x, y2: to.y });
  }
  return Draw.panel("", Draw.svg(W, Math.max(y, hy, 120), g, { label: "Stack and heap" }), {
    k: "memory",
    w: W,
  });
};
