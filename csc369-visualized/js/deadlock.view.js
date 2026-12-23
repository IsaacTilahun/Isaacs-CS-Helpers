/* Threads are circles, locks are squares, all on one ring. */
Deadlock.view = (s) => {
  const W = 460, H = 400, R = 26;
  // A thread sits next to the last lock it wants, so a cycle looks like a circle.
  const ring = [];
  for (const t of s.threads) {
    ring.push({ t: t.name });
    const l = t.locks.at(-1);
    if (!ring.some((r) => r.l === l)) ring.push({ l });
  }
  for (const l of s.locks) if (!ring.some((r) => r.l === l)) ring.push({ l });
  const at = {};
  ring.forEach((r, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / ring.length;
    at[r.t ? "t" + r.t : "l" + r.l] = { x: W / 2 + Math.cos(a) * 170, y: H / 2 + Math.sin(a) * 155 };
  });
  const inCycle = (name) => s.cycle && s.cycle.includes(name);
  let edges = "", nodes = "";
  for (const l of s.locks) {
    const h = s.holder[l];
    if (h) edges += Draw.edge({ k: "h" + l, x1: at["l" + l].x, y1: at["l" + l].y, x2: at["t" + h].x, y2: at["t" + h].y, r1: 28, r2: R + 4, arrow: true, bend: 12, tone: inCycle(h) ? "error" : l === s.lock ? "active" : "done", t: "held by" });
  }
  for (const [t, l] of Object.entries(s.waits)) edges += Draw.edge({ k: "w" + t, x1: at["t" + t].x, y1: at["t" + t].y, x2: at["l" + l].x, y2: at["l" + l].y, r1: R, r2: 30, arrow: true, bend: 12, dash: true, tone: inCycle(t) ? "error" : t === s.now ? "active" : "", t: "wants" });
  for (const t of s.threads) nodes += Draw.node({ k: "t" + t.name, ...at["t" + t.name], r: R, t: t.name, tone: inCycle(t.name) ? "error" : t.name === s.now ? "active" : s.finished.includes(t.name) ? "done" : "" });
  for (const l of s.locks) nodes += Draw.cell({ k: "l" + l, x: at["l" + l].x - 22, y: at["l" + l].y - 22, w: 44, h: 44, t: l, tone: l === s.lock ? "active" : "" });
  return Draw.pic(W, H, edges + nodes, "Threads and locks") + Draw.panel("Locks each thread needs", Draw.table({ cols: ["Thread", "In this order"], rows: s.threads.map((t) => ({ k: t.name, tone: s.finished.includes(t.name) ? "done" : "", cells: [t.name, t.locks.join(", then ")] })) }), { k: "plan" });
};
