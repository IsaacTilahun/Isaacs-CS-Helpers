/* The dependency graph, with each file's time underneath. */
Makefile.view = (s) => {
  const AT = {
    prog: [230, 20],
    "main.o": [90, 130],
    "list.o": [370, 130],
    "main.c": [20, 240],
    "list.h": [230, 240],
    "list.c": [440, 240],
  };
  const w = 110;
  const h = 44;
  let e = "";
  let g = "";
  for (const [t, ds] of Object.entries(s.needs))
    for (const d of ds)
      e += Draw.edge({
        k: t + d,
        x1: AT[t][0] + w / 2,
        y1: AT[t][1] + h + 22,
        x2: AT[d][0] + w / 2,
        y2: AT[d][1] - 3,
        arrow: true,
        tone: t === s.now ? (s.why.includes(d) ? "error" : "active") : "",
      });
  for (const [f, [x, y]] of Object.entries(AT)) {
    const t = s.time[f];
    const tone = Draw.tone({
      active: f === s.now && s.building,
      error: f === s.now ? !s.fine.includes(f) : s.stale && f === "main.o",
      done: s.fine.includes(f) || s.built.includes(f),
    });
    g += Draw.cell({ k: f, x, y, w, h, t: f, cls: "mono" + (t === null ? " loose" : ""), tone });
    g += Draw.text({
      k: "t" + f,
      x: x + w / 2,
      y: y + h + 11,
      t: t === null ? "missing" : `time ${t}${s.edited.includes(f) ? ", edited" : ""}`,
      anchor: "middle",
      cls: "small dim halo",
    });
  }
  return Draw.pic(570, 306, e + g, "Dependency graph");
};
