/* Thread A on the left, thread B on the right, shared memory in between. */
RaceCondition.view = (s) => {
  const W = 500;
  const H = 78 + s.code.length * 42;
  const col = (me, x) => {
    const t = s.th[me];
    let g = Draw.text({ x, y: 12, t: `Thread ${me}`, cls: "big" });
    s.code.forEach((c, i) => {
      const live = s.now === me && s.ran === i;
      g += Draw.cell({
        k: me + i,
        x,
        y: 30 + i * 42,
        w: 140,
        h: 36,
        t: c,
        tone: live ? (s.waiting === me || s.lost ? "error" : "active") : i < t.pc ? "done" : "",
      });
    });
    return g + Draw.text({ k: "r" + me, x, y: H - 16, t: `register: ${t.reg ?? "empty"}`, cls: "big" });
  };
  const mid = 250;
  let g = col("A", 2) + col("B", 358);
  g += Draw.text({ x: mid, y: 12, t: "count", anchor: "middle", cls: "big" });
  g += Draw.cell({
    k: "count",
    x: mid - 50,
    y: 30,
    w: 100,
    h: 78,
    t: s.count,
    cls: "huge",
    tone: s.end ? (s.count === 2 ? "done" : "error") : s.lost ? "error" : "",
  });
  if (s.lock)
    g += Draw.text({
      k: "holder",
      x: mid,
      y: 140,
      t: s.holder ? `lock held by ${s.holder}` : "lock is free",
      anchor: "middle",
      tone: s.holder ? "active" : "",
    });
  const op = s.now && s.code[s.ran];
  if (op === "load count" || op === "store count") {
    const left = s.now === "A";
    const y = 48 + s.ran * 42;
    const near = left ? 146 : 354;
    const far = left ? mid - 56 : mid + 56;
    g += Draw.edge({
      k: "move",
      x1: op[0] === "l" ? far : near,
      y1: op[0] === "l" ? 70 : y,
      x2: op[0] === "l" ? near : far,
      y2: op[0] === "l" ? y : 70,
      arrow: true,
      tone: s.lost ? "error" : "active",
    });
  }
  return Draw.pic(W, H, g, "Two threads and a shared counter", 0.68);
};
