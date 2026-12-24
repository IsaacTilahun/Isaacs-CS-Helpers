/* Nodes in a row, the new one hanging below its gap. */
/** Where the arrow from box p to box q starts and ends. Boxes are w wide and 44 tall. */
LinkedList.arrow = (p, q, w, skips) => {
  if (q.y > p.y) return { x1: p.x + w - 12, y1: p.y + 46, x2: q.x + 12, y2: q.y - 3 };
  if (q.y < p.y) return { x1: p.x + w, y1: p.y + 22, x2: q.x + 14, y2: q.y + 47 };
  const y = skips ? 6 : 22; // an arrow over other boxes leaves near the top
  return { x1: p.x + w, y1: p.y + y, x2: q.x - 3, y2: q.y + y };
};

LinkedList.view = (s) => {
  const w = 62;
  const U = 92;
  const X = 62;
  const Y = 62;
  const base = s.nodes.filter((n) => n.id !== s.fresh);
  const at = (id) =>
    id === s.fresh ? { x: X + s.index * U - U / 2 + 8, y: Y + 96 } : { x: X + id * U, y: Y };
  const W = X + base.length * U + 40;
  let e = "";
  let g = Draw.text({ x: 0, y: Y + 22, t: "first", cls: "big", tone: s.hot === "first" ? "active" : "" });
  const f = s.first === null ? null : at(s.first);
  if (f)
    e +=
      f.y === Y && f.x < X + U
        ? Draw.edge({
            k: "first",
            x1: 40,
            y1: Y + 22,
            x2: f.x - 3,
            y2: Y + 22,
            arrow: true,
            tone: s.hot === "first" ? "active" : "",
          })
        : Draw.edge({
            k: "first",
            x1: 24,
            y1: f.y === Y ? Y + 6 : Y + 38,
            x2: f.y === Y ? f.x + 20 : f.x - 3,
            y2: f.y === Y ? Y - 3 : f.y + 22,
            bend: f.y === Y ? -34 : 20,
            arrow: true,
            tone: "active",
          });
  for (const n of s.nodes) {
    const p = at(n.id);
    const on = s.reach.includes(n.id);
    const hot = s.hot === n.id;
    g += Draw.cell({
      k: "n" + n.id,
      x: p.x,
      y: p.y,
      w,
      h: 44,
      t: n.v,
      cls: on ? "" : "loose",
      tone: Draw.tone({ active: n.id === s.curr, done: n.id === s.fresh, mute: !on }),
      tag: n.id === s.curr ? "curr" : undefined,
    });
    if (on && !s.loop)
      g += Draw.text({
        k: "at" + n.id,
        x: p.x + w / 2,
        y: p.y + 58,
        t: s.reach.indexOf(n.id),
        anchor: "middle",
        cls: "small dim halo",
      });
    const tone = Draw.tone({ error: s.loop && (hot || n.id === s.fresh), active: hot });
    if (n.next === null)
      g += Draw.text({ k: "none" + n.id, x: p.x + w + 8, y: p.y + 22, t: "None", cls: "dim small" });
    else if (n.next === n.id)
      e += `<g data-k="e${n.id}" class="edge t-error"><path class="wire" d="M${p.x + w} ${
        p.y + 14
      }h26v62h${-w}v-26"/><path class="head" d="M${p.x + 26} ${p.y + 46}l-5 10h10z"/></g>`;
    else {
      const q = at(n.next);
      const skips = q.y === p.y && q.x - p.x > U * 1.6;
      e += Draw.edge({
        k: "e" + n.id,
        ...LinkedList.arrow(p, q, w, skips),
        bend: skips ? -40 : 0,
        arrow: true,
        tone: on || n.id === s.fresh ? tone : "mute",
      });
    }
  }
  return Draw.pic(W, s.fresh === null ? 130 : 240, e + g, "Linked list");
};
