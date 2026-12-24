/* The tree, and the visited nodes in order underneath. */
TreeTraversal.view = (s) => {
  const used = s.slots.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  const depth = Math.floor(Math.log2(used.at(-1) + 1));
  const R = 24;
  // Four levels keep a place for every missing node. Deeper trees only make room for what is there.
  const line = [];
  const walk = (i) => {
    if (i < s.slots.length && s.slots[i]) {
      walk(2 * i + 1);
      line[i] = count++;
      walk(2 * i + 2);
    }
  };
  let count = 0;
  walk(0);
  const W = [120, 220, 380, 640][depth] || count * 50 + 20;
  const at = (i) => {
    const d = Math.floor(Math.log2(i + 1));
    const n = 1 << d;
    return { x: depth > 3 ? 35 + line[i] * 50 : (W * (i - n + 1.5)) / n, y: 32 + d * 78 };
  };
  let e = "";
  let g = "";
  for (const i of used) {
    const p = at(i);
    if (i) {
      const q = at((i - 1) >> 1);
      e += Draw.edge({
        k: "e" + i,
        x1: q.x,
        y1: q.y,
        x2: p.x,
        y2: p.y,
        r1: R,
        r2: R,
        tone: s.open.includes(i) ? "active" : "",
      });
    }
    g += Draw.node({
      k: "n" + i,
      ...p,
      r: R,
      t: s.slots[i],
      tone: Draw.tone({ active: i === s.now && s.visiting, done: s.out.includes(i) }),
      ring: i === s.now || s.open.includes(i),
    });
  }
  const chips = s.out.map((i, j) => ({
    k: "o" + i,
    t: s.slots[i],
    tone: j === s.out.length - 1 && s.now !== null && s.visiting ? "active" : "done",
  }));
  return (
    Draw.pic(W, 64 + depth * 78, e + g, "Binary tree", 0.55) +
    (s.queue
      ? Draw.panel("Queue", Draw.chips(s.queue.map((i) => ({ k: "q" + i, t: s.slots[i] }))), {
          k: "queue",
          note: "front first",
          w: 2000,
        })
      : "") +
    Draw.panel("Visited so far", Draw.chips(chips, "none"), { k: "out", w: 2000 })
  );
};
