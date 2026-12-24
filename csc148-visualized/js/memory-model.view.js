/* Frames of variables on the left, lists on the right, an arrow for each name. */
MemoryModel.view = (s) => {
  const most = Math.max(1, ...s.objs.map((o) => o.items.length));
  const OX = 350;
  const B = Math.max(38, Math.min(46, 280 / most));
  const W = Math.max(640, OX + most * B + 10);
  const at = {};
  const gap = s.objs.length > 4 ? 70 : 92;
  s.objs.forEach((o, i) => (at[o.id] = 40 + i * gap));
  let e = "";
  let g = "";
  let y = 8;
  g += Draw.text({ x: OX, y: 12, t: "Lists", cls: "big" });
  s.frames.forEach((f, i) => {
    const vars = Object.entries(f.vars);
    const h = 34 + Math.max(1, vars.length) * 46;
    g +=
      Draw.cell({ k: "frame" + i, x: 2, y, w: 180, h, cls: i === s.frames.length - 1 ? "dep" : "" }) +
      Draw.text({ k: "fn" + i, x: 14, y: y + 16, t: f.name, cls: "dim" });
    vars.forEach(([v, id], j) => {
      const vy = y + 34 + j * 46;
      g += Draw.text({ k: `v${i}${v}`, x: 80, y: vy + 18, t: v, anchor: "end", cls: "mono big" });
      g += Draw.cell({
        k: `c${i}${v}`,
        x: 94,
        y: vy,
        w: 72,
        h: 36,
        t: id,
        tone: id === s.hot ? "active" : "",
      });
      e += Draw.edge({
        k: `e${i}${v}`,
        x1: 168,
        y1: vy + 18,
        x2: OX - 4,
        y2: at[id] + 21,
        arrow: true,
        tone: id === s.hot ? "active" : "",
      });
    });
    y += h + 12;
  });
  const alive = new Set();
  const mark = (id) => {
    if (alive.has(id)) return;
    alive.add(id);
    s.objs.find((o) => o.id === id).items.forEach((x) => x.ref && mark(x.ref));
  };
  s.frames.forEach((f) => Object.values(f.vars).forEach(mark));
  for (const o of s.objs) {
    const tone = o.id === s.hot ? "active" : alive.has(o.id) ? "" : "mute";
    g += Draw.text({
      k: "id" + o.id,
      x: OX,
      y: at[o.id] + 54,
      t: alive.has(o.id) ? o.id : `${o.id}, no longer used`,
      cls: "small dim",
    });
    o.items.forEach(
      (x, i) =>
        (g += Draw.cell({ k: `${o.id}-${i}`, x: OX + i * B, y: at[o.id], w: B, h: 42, t: x.ref ?? x, tone }))
    );
  }
  return (
    Draw.panel(
      "",
      Draw.chips(s.code ? [{ k: "code", t: s.code, tone: "active" }] : [], "program not started"),
      { k: "code", w: 2000 }
    ) +
    Draw.pic(W, Math.max(y, 40 + s.objs.length * gap, 200), e + g, "Variables and lists", 0.6) +
    (s.out
      ? Draw.panel("Printed", Draw.chips([{ k: "out", t: s.out, tone: "done" }]), { k: "out", w: 2000 })
      : "")
  );
};
