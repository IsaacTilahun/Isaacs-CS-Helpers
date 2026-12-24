/* The path, the inode that is open, the block being read, and the reads so far. */
Inodes.view = (s) => {
  const path = [
    { k: "root", t: "/", tone: Draw.tone({ active: s.at === -1 && s.phase !== "start", done: s.at > -1 }) },
    ...s.parts.map((p, i) => ({
      k: "p" + i,
      t: p,
      tone: i === s.at ? (s.failed ? "error" : "active") : i < s.at ? "done" : "",
    })),
  ];
  const rows = [];
  if (s.inode) {
    const [, direct, indirect] = s.inode;
    for (let i = 0; i < 4; i++)
      rows.push({
        k: "d" + i,
        tone: !s.blk && s.pick === i ? "active" : "",
        cells: [`pointer ${i}`, direct[i] ? `block ${direct[i]}` : "\u2013"],
      });
    rows.push({
      k: "ind",
      tone: !s.blk && s.pick === "indirect" ? "active" : "",
      cells: ["indirect", indirect ? `block ${indirect}` : "\u2013"],
    });
  }
  const c = s.content;
  const drawBlock = () => {
    if (!c) return Draw.table({ cols: ["Contents"], rows: [], empty: "nothing read yet" });
    const row = (k, isPicked, cells) => ({ k, tone: isPicked ? "active" : "", cells });
    if (c.names) {
      const rows = Object.entries(c.names).map(([name, inode]) => row(name, s.pick === name, [name, inode]));
      return Draw.table({ cols: ["Name", "Inode"], rows });
    }
    if (c.pointers) {
      const rows = c.pointers.map((p, i) => row("e" + i, s.pick === i, [i, `block ${p}`]));
      return Draw.table({ cols: ["Entry", "Points to"], rows });
    }
    return Draw.table({ cols: ["Data"], rows: [row("data", true, [c.data])] });
  };
  const block = drawBlock();
  const reads = s.reads.map((r, i) => ({
    k: "r" + i,
    t: r,
    tone: i === s.reads.length - 1 && s.phase !== "end" ? "active" : "done",
  }));
  return (
    Draw.panel("Path", Draw.chips(path), { k: "path", w: 2000 }) +
    Draw.panel(
      s.ino ? `Inode ${s.ino}` : "Inode",
      Draw.table({ cols: ["Pointer", "Where"], rows, empty: "nothing read yet" }),
      { k: "inode", w: 280 }
    ) +
    Draw.panel(s.blk ? `Block ${s.blk}` : "Block", block, { k: "block", w: 280 }) +
    Draw.panel("Disk reads", Draw.chips(reads, "none"), { k: "reads", w: 2000 })
  );
};
