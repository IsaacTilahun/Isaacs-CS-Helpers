/* src on top, dest and its neighbour underneath. */
CStrings.view = (s) => {
  const B = 44;
  const W = Math.max(s.src.length, s.mem.length) * B + 40;
  const ch = (c) => (c === null ? "?" : c === 0 ? "\\0" : c === " " ? "\u2423" : c);
  let g = Draw.text({ x: 2, y: 10, t: "src", cls: "mono big" });
  s.src.forEach(
    (c, i) =>
      (g += Draw.cell({
        k: "s" + i,
        x: 2 + i * B,
        y: 26,
        w: B,
        h: 42,
        t: ch(c),
        cls: "mono",
        tone: i === s.from ? "active" : "",
      }))
  );
  const x = (i) => 2 + i * B + (i >= s.size ? 16 : 0) + (i >= s.own ? 16 : 0);
  g +=
    Draw.text({ x: 2, y: 116, t: "dest", cls: "mono big" }) +
    Draw.text({ x: x(s.size), y: 116, t: "name", cls: "mono big" }) +
    (s.mem.length > s.own ? Draw.text({ x: x(s.own), y: 116, t: "not yours", cls: "big" }) : "");
  s.mem.forEach((c, i) => {
    const bad = s.hurt.includes(i) || (s.over && i >= s.size && s.read.includes(i));
    const tone = Draw.tone({ error: bad, active: i === s.hot, done: s.read.includes(i) && !s.name });
    g += Draw.cell({ k: "m" + i, x: x(i), y: 132, w: B, h: 42, t: ch(c), cls: "mono", tone });
    g += Draw.text({
      x: x(i) + B / 2,
      y: 188,
      t: i < s.size ? i : i < s.own ? i - s.size : "",
      anchor: "middle",
      cls: "small dim",
    });
  });
  if (s.from !== null)
    g += Draw.edge({
      k: "copy",
      x1: 2 + s.from * B + B / 2,
      y1: 70,
      x2: x(s.hot) + B / 2,
      y2: 130,
      arrow: true,
      tone: s.hurt.includes(s.hot) ? "error" : "active",
    });
  return (
    Draw.pic(W, 200, g, "Arrays in memory") +
    (s.printed === null
      ? ""
      : Draw.panel("Printed", Draw.chips([{ k: "out", t: s.printed, tone: s.over ? "error" : "done" }]), {
          k: "out",
          w: 2000,
        }))
  );
};
