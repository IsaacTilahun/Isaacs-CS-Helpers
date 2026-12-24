/* Producer code, the buffer with its semaphores, consumer code. */
BoundedBuffer.view = (s) => {
  const W = 760;
  const H = 270;
  const col = (me, x, title) => {
    const t = s.th[me];
    let g = Draw.text({ x, y: 12, t: title, cls: "big" });
    s.code[me].forEach((c, i) => {
      const here = s.now === me && s.ran === i;
      g += Draw.cell({
        k: me + i,
        x,
        y: 30 + i * 40,
        w: 150,
        h: 34,
        t: c,
        tone: Draw.tone({ error: t.asleep && t.pc === i, active: here }),
      });
    });
    return (
      g +
      Draw.text({
        k: "z" + me,
        x,
        y: H - 26,
        t: t.asleep ? `asleep, waiting for ${t.asleep}` : "",
        tone: "error",
      })
    );
  };
  let g = col("P", 2, "Producer") + col("C", 606, "Consumer");
  const B = Math.min(62, 440 / s.size - 6);
  const x0 = 380 - (s.size * (B + 6) - 6) / 2;
  g += Draw.text({ x: 380, y: 12, t: "Buffer", anchor: "middle", cls: "big" });
  for (let i = 0; i < s.size; i++)
    g += Draw.cell({ k: "slot" + i, x: x0 + i * (B + 6), y: 30, w: B, h: B, cls: "loose" });
  s.buffer.forEach(
    (v, i) =>
      (g += Draw.cell({
        k: "item" + v,
        x: x0 + i * (B + 6),
        y: 30,
        w: B,
        h: B,
        t: v,
        cls: "huge",
        tone: s.touched === "buffer" && s.now === "P" && i === s.buffer.length - 1 ? "active" : "done",
      }))
  );
  ["empty", "mutex", "full"].forEach((name, i) => {
    const x = 380 + (i - 1) * 104;
    g += Draw.cell({
      k: name,
      x: x - 32,
      y: 150,
      w: 64,
      h: 52,
      t: s.sem[name],
      cls: "huge",
      tone:
        s.touched === name
          ? s.stuck || (s.sem[name] === 0 && s.th[s.now]?.asleep)
            ? "error"
            : "active"
          : "",
    });
    g += Draw.text({ x, y: 220, t: name, anchor: "middle", cls: "dim" });
  });
  return Draw.pic(W, H, g, "Producer, buffer and consumer");
};
