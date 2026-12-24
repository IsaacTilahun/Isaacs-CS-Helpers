/** Rows of the picture: the goal on top, source files at the bottom. */
Makefile.rows = ({ needs, goal, sources }) => {
  const level = { [goal]: 0 };
  const sink = (file) =>
    (needs[file] || []).forEach((f) => {
      if (needs[f] && !(level[f] > level[file])) {
        level[f] = level[file] + 1;
        sink(f);
      }
    });
  sink(goal);
  const rows = [];
  for (const target of Object.keys(needs)) (rows[level[target] ?? 0] ??= []).push(target);
  return [...rows, sources].filter((row) => row?.length);
};

/* The dependency graph, with each file's time underneath. */
Makefile.view = (s) => {
  const w = 116;
  const h = 44;
  const gap = 24;
  const rows = Makefile.rows(s);
  const W = Math.max(490, Math.max(...rows.map((row) => row.length)) * (w + gap));
  const at = {};
  rows.forEach((row, r) =>
    row.forEach((file, i) => (at[file] = { x: ((i + 0.5) * W) / row.length - w / 2, y: 6 + r * 106 }))
  );

  let arrows = "";
  let files = "";
  for (const [target, needed] of Object.entries(s.needs))
    for (const file of needed)
      arrows += Draw.edge({
        k: `${target}>${file}`,
        x1: at[target].x + w / 2,
        y1: at[target].y + h + 22,
        x2: at[file].x + w / 2,
        y2: at[file].y - 3,
        arrow: true,
        tone: target === s.now ? (s.why.includes(file) ? "error" : "active") : "",
      });
  for (const [file, { x, y }] of Object.entries(at)) {
    const time = s.time[file];
    const settled = s.fine.includes(file) || s.built.includes(file);
    files += Draw.cell({
      k: "f-" + file,
      x,
      y,
      w,
      h,
      t: file,
      cls: "mono" + (time === null ? " loose" : ""),
      tone: Draw.tone({
        active: file === s.now && s.building,
        error: (file === s.now && !settled) || file === s.stale,
        done: settled,
      }),
    });
    files += Draw.text({
      k: "t-" + file,
      x: x + w / 2,
      y: y + h + 11,
      t: time === null ? "missing" : `time ${time}${s.edited.includes(file) ? ", edited" : ""}`,
      anchor: "middle",
      cls: "small dim halo",
    });
  }
  return Draw.pic(W, rows.length * 106 - 34, arrows + files, "Which file needs which");
};
