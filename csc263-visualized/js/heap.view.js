/* The array drawn as a tree, and the array itself, with the same highlights. */
Heap.view = (s) => {
  const n = s.A.length;
  const depth = n ? Math.floor(Math.log2(n)) : 0;
  const W = [120, 220, 360, 620][depth] || (1 << depth) * 54;
  const R = 24;
  const B = Math.min(48, 700 / 15);
  const at = (i) => {
    const d = Math.floor(Math.log2(i));
    const k = 1 << d;
    return { x: (W * (i - k + 0.5)) / k, y: 46 + d * 76 };
  };
  const tone = (i) => Draw.tone({ active: s.hot[0] === i, done: s.hot.includes(i) });
  let e = "";
  let g = "";
  let a = "";
  s.A.forEach((x, j) => {
    const i = j + 1;
    const p = at(i);
    if (j) {
      const q = at(i >> 1);
      e += Draw.edge({
        k: "e" + i,
        x1: q.x,
        y1: q.y,
        x2: p.x,
        y2: p.y,
        r1: R,
        r2: R,
        tone: s.hot.includes(i) && s.hot.includes(i >> 1) ? "active" : "",
      });
    }
    g += Draw.node({ k: "n" + x.id, ...p, r: R, t: x.v, tone: tone(i), note: i, noteAt: "top" });
    a +=
      Draw.cell({ k: "a" + x.id, x: 2 + j * B, y: 4, w: B, h: 42, t: x.v, tone: tone(i) }) +
      Draw.text({ x: 2 + (j + 0.5) * B, y: 60, t: i, anchor: "middle", cls: "small dim" });
  });
  return (
    Draw.pic(W, 78 + depth * 76, e + g, "Heap as a tree", 0.55) +
    Draw.panel("The same heap as an array", Draw.svg(Math.max(n * B + 4, 200), 72, a, { label: "Array" }), {
      k: "array",
      w: 2000,
    }) +
    (s.out !== null
      ? Draw.panel("Taken out", Draw.chips([{ k: "o", t: s.out, tone: "done" }]), { k: "out" })
      : "")
  );
};
