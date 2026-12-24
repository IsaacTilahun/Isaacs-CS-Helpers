/* Threads are circles, locks are squares, all on one ring. */
Deadlock.view = (s) => {
  const R = 26;
  // A thread sits next to the last lock it wants, so a cycle looks like a circle.
  const ring = [];
  for (const t of s.threads) {
    ring.push({ t: t.name });
    const l = t.locks.at(-1);
    if (!ring.some((r) => r.l === l)) ring.push({ l });
  }
  for (const l of s.locks) if (!ring.some((r) => r.l === l)) ring.push({ l });
  const rx = Math.max(170, ring.length * 13);
  const ry = Math.max(155, ring.length * 12);
  const W = 2 * rx + 120;
  const H = 2 * ry + 90;
  const at = {};
  ring.forEach((r, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / ring.length;
    at[r.t ? "t" + r.t : "l" + r.l] = { x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry };
  });
  const inCycle = (name) => s.cycle && s.cycle.includes(name);
  let edges = "";
  let nodes = "";
  for (const l of s.locks) {
    const h = s.holder[l];
    if (h)
      edges += Draw.edge({
        k: "h" + l,
        x1: at["l" + l].x,
        y1: at["l" + l].y,
        x2: at["t" + h].x,
        y2: at["t" + h].y,
        r1: 28,
        r2: R + 4,
        arrow: true,
        bend: 12,
        tone: inCycle(h) ? "error" : l === s.lock ? "active" : "done",
        t: "held by",
      });
  }
  for (const [t, l] of Object.entries(s.waits))
    edges += Draw.edge({
      k: "w" + t,
      x1: at["t" + t].x,
      y1: at["t" + t].y,
      x2: at["l" + l].x,
      y2: at["l" + l].y,
      r1: R,
      r2: 30,
      arrow: true,
      bend: 12,
      dash: true,
      tone: Draw.tone({ error: inCycle(t), active: t === s.now }),
      t: "wants",
    });
  for (const t of s.threads)
    nodes += Draw.node({
      k: "t" + t.name,
      ...at["t" + t.name],
      r: R,
      t: t.name,
      tone: Draw.tone({
        error: inCycle(t.name),
        active: t.name === s.now,
        done: s.finished.includes(t.name),
      }),
    });
  for (const l of s.locks)
    nodes += Draw.cell({
      k: "l" + l,
      x: at["l" + l].x - 22,
      y: at["l" + l].y - 22,
      w: 44,
      h: 44,
      t: l,
      tone: l === s.lock ? "active" : "",
    });
  return (
    Draw.pic(W, H, edges + nodes, "Threads and locks") +
    Draw.panel(
      "Locks each thread needs",
      Draw.table({
        cols: ["Thread", "In this order"],
        rows: s.threads.map((t) => ({
          k: t.name,
          tone: s.finished.includes(t.name) ? "done" : "",
          cells: [t.name, t.locks.join(", then ")],
        })),
      }),
      { k: "plan" }
    )
  );
};
