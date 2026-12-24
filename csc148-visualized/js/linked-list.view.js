/* Nodes in a row, the new one hanging below its gap. */
LinkedList.view = (s) => {
  const w = 74;
  const U = 112;
  const X = 78;
  const Y = 62;
  const base = s.nodes.filter((n) => n.id !== s.fresh);
  const shift = s.fresh === null ? 0 : U / 2;
  const at = (id) =>
    id === s.fresh
      ? { x: X + s.index * U - U / 2 + shift + 8, y: Y + 96 }
      : { x: X + id * U + (s.fresh !== null && id >= s.index ? shift : 0), y: Y };
  const W = X + base.length * U + shift + 60;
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
      tone: n.id === s.curr ? "active" : n.id === s.fresh ? "done" : on ? "" : "mute",
      tag: n.id === s.curr ? "curr" : undefined,
    });
    const tone = hot ? (s.loop ? "error" : "active") : s.loop && n.id === s.fresh ? "error" : "";
    if (n.next === null)
      g += Draw.text({ k: "none" + n.id, x: p.x + w + 8, y: p.y + 22, t: "None", cls: "dim small" });
    else if (n.next === n.id)
      e += `<g data-k="e${n.id}" class="edge t-error"><path class="wire" d="M${p.x + w} ${p.y + 14}h26v62h${
        -w - 0
      }v-26"/><path class="head" d="M${p.x + 26} ${p.y + 46}l-5 10h10z"/></g>`;
    else {
      const q = at(n.next);
      const down = q.y > p.y;
      const up = q.y < p.y;
      const skip = !down && !up && q.x - p.x > U * 1.6;
      e += Draw.edge({
        k: "e" + n.id,
        x1: down ? p.x + w - 12 : p.x + w,
        y1: down ? p.y + 46 : skip ? p.y + 6 : p.y + 22,
        x2: down ? q.x + 12 : up ? q.x + 14 : q.x - 3,
        y2: down ? q.y - 3 : up ? q.y + 47 : skip ? q.y + 6 : q.y + 22,
        bend: skip ? -40 : 0,
        arrow: true,
        tone: on || n.id === s.fresh ? tone : "mute",
      });
    }
  }
  return Draw.pic(W, s.fresh === null ? 130 : 240, e + g, "Linked list", 0.6);
};
