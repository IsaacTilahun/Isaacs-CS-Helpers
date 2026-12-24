/* Commits left to right, one lane per branch, names hanging off commits. */
GitBranches.view = (s) => {
  const w = Math.max(72, s.long * 8.4 + 14);
  const U = w + 8;
  const R = 23;
  const HEAD = 18; // extra height for the word HEAD on the current branch
  const TOP = 52;
  const L = Math.max(120, 62 + HEAD + s.pile * 29);
  const X = w / 2 + 2;
  const at = {};
  s.commits.forEach((c, i) => (at[c.id] = { x: X + i * U, y: TOP + c.lane * L }));
  let e = "";
  let g = "";
  for (const c of s.commits)
    for (const p of c.parents)
      e += Draw.edge({
        k: c.id + p,
        x1: at[c.id].x,
        y1: at[c.id].y,
        x2: at[p].x,
        y2: at[p].y,
        r1: R,
        r2: R + 2,
        arrow: true,
        tone: c.id === s.hot ? "active" : "",
      });
  for (const c of s.commits)
    g += Draw.node({
      k: c.id,
      ...at[c.id],
      r: R,
      t: c.id,
      tone: Draw.tone({ active: c.id === s.hot, done: c.id === s.base }),
    });
  for (const c of s.commits)
    if (c.parents.length < 2 && c.files.length)
      g += Draw.text({
        k: "f" + c.id,
        x: at[c.id].x,
        y: at[c.id].y - R - 11,
        t: c.files[0].length * 7.5 > U ? c.files[0].slice(0, Math.floor(U / 7.5) - 1) + "\u2026" : c.files[0],
        anchor: "middle",
        cls: "small dim halo",
      });
  // Names hang below their commit, the current branch first.
  const below = {};
  const names = Object.entries(s.branches).sort(([a], [b]) => (b === s.head) - (a === s.head));
  for (const [name, id] of names) {
    const on = name === s.head;
    const y = below[id] ?? at[id].y + R + 8;
    below[id] = y + 29 + (on ? HEAD : 0);
    g += Draw.cell({
      k: "b-" + name,
      x: at[id].x - w / 2,
      y,
      w,
      h: 26 + (on ? HEAD : 0),
      t: on ? ["HEAD", name] : name,
      cls: "round",
      tone: Draw.tone({ error: on && s.clash, active: name === s.moved }),
    });
  }
  const W = Math.max(400, s.commits.length * U + 4);
  const H = TOP + (s.lanes.length - 1) * L + Math.max(90, 34 + HEAD + s.pile * 29);
  return (
    Draw.panel(
      "",
      Draw.chips(
        s.cmd ? [{ k: "cmd", t: s.cmd, tone: s.clash ? "error" : "active" }] : [],
        "arrows point to parents, HEAD marks the branch you are on"
      ),
      { k: "cmd", w: 2000 }
    ) + Draw.pic(W, H, e + g, "Commit graph")
  );
};
