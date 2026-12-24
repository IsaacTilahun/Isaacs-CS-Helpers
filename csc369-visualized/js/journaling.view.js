/* The journal on top, the real places underneath. */
Journaling.view = (s) => {
  const W = 490;
  const w = 90;
  const gap = 8;
  const NEW = { inode: "a, b, 7", bitmap: "7 used", data: "new text" };
  const OLD = { inode: "a, b", bitmap: "7 free", data: "junk" };
  const hot = (where, k) => s.hot && s.hot[0] === where && s.hot[1] === k;
  let g = "";
  if (s.journal) {
    g += Draw.text({ x: 2, y: 10, t: "Journal", cls: "big" });
    Object.keys(s.log).forEach((k, i) => {
      const on = s.log[k];
      g += Draw.cell({
        k: "j" + k,
        x: 2 + i * (w + gap),
        y: 28,
        w,
        h: 56,
        t: on ? (NEW[k] ? [k, NEW[k]] : k) : "",
        cls: on ? "" : "loose",
        tone: Draw.tone({ active: hot("log", k), done: on }),
      });
    });
  }
  const y = s.journal ? 128 : 10;
  g += Draw.text({ x: 2, y, t: "Real places on disk", cls: "big" });
  ["inode", "bitmap", "data"].forEach((k, i) => {
    const on = s.disk[k];
    const bad = s.end && !s.ok;
    g += Draw.cell({
      k: "d" + k,
      x: 2 + (i + (s.journal ? 1 : 0)) * (w + gap),
      y: y + 18,
      w,
      h: 64,
      t: [k, on ? NEW[k] : OLD[k]],
      tone: Draw.tone({ active: hot("disk", k), error: bad, done: on }),
    });
    if (s.journal && hot("disk", k))
      g += Draw.edge({
        k: "copy",
        x1: 2 + (i + 1) * (w + gap) + w / 2,
        y1: 86,
        x2: 2 + (i + 1) * (w + gap) + w / 2,
        y2: y + 16,
        arrow: true,
        tone: "active",
      });
  });
  return (
    Draw.pic(s.journal ? W : 420, y + 90, g, "Journal and disk") +
    Draw.panel(
      "",
      Draw.facts([
        ["Power", s.down ? { t: "crashed", tone: "error" } : s.crashed ? "back on" : "on"],
        ...(s.end
          ? [["File system", { t: s.ok ? "consistent" : "broken", tone: s.ok ? "done" : "error" }]]
          : []),
      ]),
      { k: "facts", w: 2000 }
    )
  );
};
