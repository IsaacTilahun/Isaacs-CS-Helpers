/* Two processes side by side: their code and what state they are in. */
WaitZombie.view = (s) => {
  const col = (me, x, title) => {
    const st = s.st[me];
    const off = st === "gone" || st === "not born";
    let g = Draw.cell({
      k: "st" + me,
      x,
      y: 2,
      w: 190,
      h: 68,
      t: [title, st === "blocked" ? "asleep in wait" : st === "zombie" ? "zombie, exit code 3" : st],
      cls: "round" + (off ? " loose" : ""),
      tone: Draw.tone({ error: st === "zombie", active: s.now === me, mute: off }),
    });
    s.code[me].forEach(
      (c, i) =>
        (g += Draw.cell({
          k: me + i,
          x,
          y: 90 + i * 42,
          w: 190,
          h: 36,
          t: c,
          cls: "mono",
          tone: Draw.tone({ active: s.now === me && s.ran === i, done: i < s.pc[me], mute: off }),
        }))
    );
    return g;
  };
  let g = col("P", 2, "Parent, 100") + col("C", 296, "Child, 101");
  if (s.st.C !== "not born" && s.st.C !== "gone")
    g +=
      s.parentOfC === "1"
        ? Draw.text({ k: "init", x: 244, y: 36, t: "init", anchor: "middle", tone: "active" })
        : Draw.edge({ k: "tie", x1: 194, y1: 36, x2: 294, y2: 36, arrow: true });
  if (s.got !== null)
    g += Draw.text({
      k: "got",
      x: 2,
      y: 274,
      t: `WEXITSTATUS(status) is ${s.got}`,
      cls: "big",
      tone: "done",
    });
  return Draw.pic(488, 288, g, "Parent and child processes");
};
