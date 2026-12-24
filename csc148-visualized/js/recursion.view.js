/* The stack of frames on the left, the call tree on the right. */
Recursion.view = (s) => {
  const cut = (t, chars) => (t.length > chars ? t.slice(0, Math.max(1, chars - 1)) + "\u2026" : t);
  const FW = 312;
  const FH = 52;
  let g = "";
  s.stack.forEach((f, i) => {
    const top = i === s.stack.length - 1;
    const status =
      f.value !== null
        ? `returns ${f.value}`
        : f.waiting
        ? `${f.note ? f.note + ", " : ""}waiting for ${f.waiting}`
        : f.note || "running";
    g += Draw.cell({
      k: "f" + f.id,
      x: 2,
      y: 4 + (s.tallest - 1 - i) * FH,
      w: FW,
      h: FH,
      t: [cut(f.call, 33), cut(status, 34)],
      align: "start",
      cls: "small",
      tone: Draw.tone({ done: f.value !== null, active: top }),
    });
  });
  if (!s.stack.length)
    g += Draw.text({
      k: "none",
      x: FW / 2,
      y: s.tallest * FH - 20,
      t: "empty",
      anchor: "middle",
      cls: "dim",
    });
  g += `<path d="M0 ${4 + s.tallest * FH}H${FW + 4}" stroke="var(--ink)" stroke-width="3"/>`;

  // Lay out the finished tree, then draw only the calls made so far.
  const kids = (p) => s.plan.filter((q) => q.parent === p.id);
  const { pos, width, depth } = Draw.layoutTree(s.plan[0], kids);
  const leaves = (p) => kids(p).reduce((t, q) => t + leaves(q), 0) || 1;
  const GX = 58;
  const GY = 72;
  const W = Math.max(width * GX, 130) + 8;
  const H = 44 + depth * GY + 24;
  const off = (W - width * GX) / 2 + GX / 2;
  const at = (id) => {
    const p = pos.get(s.plan[id]);
    return { x: off + p.x * GX, y: 22 + p.depth * GY };
  };
  let tree = "";
  let boxes = "";
  for (const nd of s.nodes) {
    const p = at(nd.id);
    const room = leaves(s.plan[nd.id]) * GX - 10;
    const t = cut(nd.arg, Math.floor((Math.max(room, 46) - 10) / 9.1));
    const w = Math.max(40, t.length * 9.1 + 12);
    if (nd.parent !== null) {
      const q = at(nd.parent);
      tree += Draw.edge({
        k: "e" + nd.id,
        x1: q.x,
        y1: q.y + (s.nodes[nd.parent].value === null ? 16 : 38), // start below the answer
        x2: p.x,
        y2: p.y - 16,
        tone: Draw.tone({ active: nd.status === "active", done: nd.status === "returned" }),
      });
    }
    boxes += Draw.cell({
      k: "n" + nd.id,
      x: p.x - w / 2,
      y: p.y - 16,
      w,
      h: 32,
      t,
      tone: Draw.tone({ done: nd.status === "returned", active: nd.status === "active" }),
    });
    if (nd.value !== null)
      boxes += Draw.text({
        k: "v" + nd.id,
        x: p.x,
        y: p.y + 26,
        t: `= ${nd.value}`,
        anchor: "middle",
        cls: "mono halo",
        tone: "done",
      });
  }
  const name = { factorial: "factorial", fib: "fib", nested: "nested_sum" }[s.fn];
  return (
    Draw.panel("Call stack", Draw.svg(FW + 6, s.tallest * FH + 8, g, { label: "Call stack" }), {
      w: FW + 6,
      note: "newest on top",
    }) +
    Draw.panel("Call tree", Draw.svg(W, H, tree + boxes, { label: "Call tree" }), {
      w: W,
      note: `arguments to ${name}`,
    })
  );
};
