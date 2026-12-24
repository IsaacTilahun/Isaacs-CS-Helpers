/* Values above the line going right, gradients below it coming back. */
Backprop.view = (s) => {
  const R = 30;
  const { f } = Backprop;
  const at = {
    x: [44, 60],
    w: [44, 160],
    b: [160, 260],
    z: [160, 110],
    h: [300, 110],
    v: [300, 230],
    y: [440, 110],
    t: [440, 230],
    L: [580, 110],
  };
  const E = [
    ["x", "z"],
    ["w", "z"],
    ["b", "z"],
    ["z", "h"],
    ["h", "y"],
    ["v", "y"],
    ["y", "L"],
    ["t", "L"],
  ];
  let e = "";
  let g = "";
  for (const [u, v] of E) {
    const lit = s.back ? s.now === u && s.grad[u] !== undefined : s.now === v;
    const [a, b] = [at[u], at[v]];
    e +=
      s.back && s.grad[u] !== undefined
        ? Draw.edge({
            k: u + v,
            x1: b[0],
            y1: b[1],
            x2: a[0],
            y2: a[1],
            r1: R,
            r2: R + 2,
            arrow: true,
            tone: lit ? (s.grad[u] ? "active" : "error") : "done",
          })
        : Draw.edge({
            k: u + v,
            x1: a[0],
            y1: a[1],
            x2: b[0],
            y2: b[1],
            r1: R,
            r2: R + 2,
            arrow: true,
            tone: lit ? "active" : "",
          });
  }
  for (const [k, [x, y]] of Object.entries(at)) {
    const has = s.val[k] !== undefined;
    const own = "wbv".includes(k);
    g += Draw.node({
      k,
      x,
      y,
      r: R,
      t: has ? [k, f(s.val[k])] : k,
      tone: s.now === k ? (s.back && !s.grad[k] ? "error" : "active") : own ? "done" : "",
    });
    if (s.grad[k] !== undefined)
      g += Draw.text({
        k: "g" + k,
        x,
        y: "zhy".includes(k) ? y - R - 14 : y + R + 16,
        t: `slope ${f(s.grad[k])}`,
        anchor: "middle",
        tone: s.grad[k] ? "active" : "error",
      });
  }
  const rows = s.after
    ? ["w", "b", "v", "L"].map((k) => ({
        k,
        tone: k === "L" ? "active" : "",
        cells: [k === "L" ? "loss" : k, f(s.val[k]), k === "L" ? "" : f(s.grad[k]), f(s.after[k])],
      }))
    : [];
  return (
    Draw.panel(
      "",
      Draw.chips(
        s.sum ? [{ k: "sum", t: s.sum, tone: "active" }] : [],
        s.after ? "" : "the tinted circles can be trained"
      ),
      { k: "sum", w: 2000 }
    ) +
    Draw.pic(630, 324, e + g, "Network") +
    (s.after
      ? Draw.panel("One small step", Draw.table({ cols: ["", "before", "slope", "after"], rows }), {
          k: "after",
        })
      : "")
  );
};
