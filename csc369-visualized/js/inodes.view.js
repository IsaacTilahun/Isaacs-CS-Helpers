/* The path, the inode that is open, the block being read, and the reads so far. */
Inodes.view = (s) => {
  const path = [{ k: "root", t: "/" , tone: s.at === -1 && s.phase !== "start" ? "active" : s.at > -1 ? "done" : "" }, ...s.parts.map((p, i) => ({ k: "p" + i, t: p, tone: i === s.at ? (s.failed ? "error" : "active") : i < s.at ? "done" : "" }))];
  const rows = [];
  if (s.inode) {
    const [, direct, indirect] = s.inode;
    for (let i = 0; i < 4; i++) rows.push({ k: "d" + i, tone: !s.blk && s.pick === i ? "active" : "", cells: [`pointer ${i}`, direct[i] ? `block ${direct[i]}` : "\u2013"] });
    rows.push({ k: "ind", tone: !s.blk && s.pick === "indirect" ? "active" : "", cells: ["indirect", indirect ? `block ${indirect}` : "\u2013"] });
  }
  const c = s.content;
  const block = !c
    ? Draw.table({ cols: ["Contents"], rows: [], empty: "nothing read yet" })
    : c.names
      ? Draw.table({ cols: ["Name", "Inode"], rows: Object.entries(c.names).map(([n, i]) => ({ k: n, tone: s.pick === n ? "active" : "", cells: [n, i] })) })
      : c.pointers
        ? Draw.table({ cols: ["Entry", "Points to"], rows: c.pointers.map((p, i) => ({ k: "e" + i, tone: s.pick === i ? "active" : "", cells: [i, `block ${p}`] })) })
        : Draw.table({ cols: ["Data"], rows: [{ k: "data", tone: "active", cells: [c.data] }] });
  const reads = s.reads.map((r, i) => ({ k: "r" + i, t: r, tone: i === s.reads.length - 1 && s.phase !== "end" ? "active" : "done" }));
  return (
    Draw.panel("Path", Draw.chips(path), { k: "path", w: 2000 }) +
    Draw.panel(s.ino ? `Inode ${s.ino}` : "Inode", Draw.table({ cols: ["Pointer", "Where"], rows, empty: "nothing read yet" }), { k: "inode", w: 280 }) +
    Draw.panel(s.blk ? `Block ${s.blk}` : "Block", block, { k: "block", w: 280 }) +
    Draw.panel("Disk reads", Draw.chips(reads, "none"), { k: "reads", w: 2000 })
  );
};
