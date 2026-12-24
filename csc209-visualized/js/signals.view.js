/* The program on the left, the handler on the right, the pending bit between. */
Signals.view = (s) => {
  const H = Math.max(230, 34 + s.code.length * 42);
  let g =
    Draw.text({ x: 2, y: 10, t: "Program", cls: "big" }) +
    Draw.text({ x: 342, y: 10, t: "Handler", cls: "big" });
  s.code.forEach(
    (c, i) =>
      (g += Draw.cell({
        k: "c" + i,
        x: 2,
        y: 28 + i * 42,
        w: 228,
        h: 36,
        t: c,
        align: "start",
        tone: Draw.tone({
          error: i === s.pc && s.dead,
          active: i === s.pc && !s.inHandler,
          done: i <= s.pc,
          mute: s.dead,
        }),
      }))
  );
  g += Draw.cell({
    k: "h",
    x: 342,
    y: 28,
    w: 146,
    h: 60,
    t: ["handler()", `ran ${s.runs} time${s.runs === 1 ? "" : "s"}`],
    tone: s.inHandler ? "active" : "",
  });
  const y = 28 + Math.max(0, s.pc) * 42 + 18;
  if (s.inHandler)
    g += Draw.edge({ k: "jump", x1: 232, y1: y, x2: 338, y2: 58, arrow: true, tone: "active" });
  if (s.arrow)
    g +=
      Draw.edge({ k: "sig", x1: 330, y1: y + 18, x2: 234, y2: y + 18, arrow: true, tone: "error" }) +
      Draw.text({ k: "sigt", x: 285, y: y + 34, t: s.signal, anchor: "middle", tone: "error" });
  g +=
    Draw.text({
      k: "p",
      x: 342,
      y: 118,
      t: `Pending: ${s.pending ? "yes" : "no"}`,
      tone: s.pending ? "active" : "",
    }) +
    Draw.text({
      k: "b",
      x: 342,
      y: 144,
      t: `Blocked: ${s.blocked ? "yes" : "no"}`,
      tone: s.blocked ? "active" : "",
    });
  return Draw.pic(490, H, g, "Program and signal handler");
};
