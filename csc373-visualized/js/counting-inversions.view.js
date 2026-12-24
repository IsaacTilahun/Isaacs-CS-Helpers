/* The list, then the two halves being merged underneath. */
CountingInversions.view = (s) => {
  const B = s.A.length > 12 ? 42 : 54;
  const n = s.A.length;
  const W = n * B + 60;
  const mid = s.range ? (s.range[1] - s.range[0]) >> 1 : 0;
  let g = "";
  s.A.forEach((x, i) => {
    const on = s.range && i >= s.range[0] && i < s.range[1];
    g += Draw.cell({
      k: "a" + i,
      x: 2 + i * B,
      y: 24,
      w: B,
      h: 42,
      t: x.v,
      tone: !s.range ? "done" : on ? "" : "mute",
    });
  });
  g += Draw.text({ x: 2, y: 8, t: "List", cls: "dim" });
  if (s.range) {
    const x0 = 2;
    const rx = x0 + mid * B + 40;
    const size = s.range[1] - s.range[0];
    g +=
      Draw.text({ x: x0, y: 98, t: "Left half", cls: "dim" }) +
      Draw.text({ x: rx, y: 98, t: "Right half", cls: "dim" }) +
      Draw.text({ x: x0, y: 190, t: "Merged", cls: "dim" });
    const usedL = mid - s.L.length;
    const usedR = size - mid - s.R.length;
    for (let i = 0; i < mid; i++)
      if (i < usedL) g += Draw.cell({ k: "gl" + i, x: x0 + i * B, y: 114, w: B, h: 42, cls: "loose" });
    for (let i = 0; i < size - mid; i++)
      if (i < usedR) g += Draw.cell({ k: "gr" + i, x: rx + i * B, y: 114, w: B, h: 42, cls: "loose" });
    s.L.forEach(
      (x, i) =>
        (g += Draw.cell({
          k: "m" + x.id,
          x: x0 + (usedL + i) * B,
          y: 114,
          w: B,
          h: 42,
          t: x.v,
          tone: s.over.includes(x.id) ? "error" : "",
        }))
    );
    s.R.forEach(
      (x, i) => (g += Draw.cell({ k: "m" + x.id, x: rx + (usedR + i) * B, y: 114, w: B, h: 42, t: x.v }))
    );
    s.out.forEach(
      (x, i) =>
        (g += Draw.cell({
          k: "m" + x.id,
          x: x0 + i * B,
          y: 206,
          w: B,
          h: 42,
          t: x.v,
          tone: x.id === s.pick ? "active" : "done",
        }))
    );
  }
  return (
    Draw.pic(W, 252, g, "Lists being merged") +
    Draw.panel(
      "",
      Draw.facts([
        ["Inversions so far", s.total],
        [
          "In this step",
          { t: s.over.length ? `+${s.over.length}` : "0", tone: s.over.length ? "error" : "" },
        ],
      ]),
      { k: "facts" }
    )
  );
};
