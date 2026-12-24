/* Producer code, the buffer with its semaphores, consumer code. On a phone the buffer goes underneath. */
BoundedBuffer.view = (s) =>
  `<div class="on-wide" data-k="wide">${BoundedBuffer.draw(s, false)}</div>` +
  `<div class="on-phone" data-k="tall">${BoundedBuffer.draw(s, true)}</div>`;

BoundedBuffer.draw = (s, tall) => {
  const W = tall ? 340 : 760;
  const mid = W / 2;
  const top = tall ? 270 : 0; // where the buffer starts
  const id = tall ? "tall-" : "";
  const col = (me, x, title) => {
    const t = s.th[me];
    let g = Draw.text({ x, y: 12, t: title, cls: "big" });
    s.code[me].forEach((c, i) => {
      const here = s.now === me && s.ran === i;
      g += Draw.cell({
        k: id + me + i,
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
        k: id + "z" + me,
        x,
        y: 244,
        t: t.asleep ? `asleep${tall ? "" : ", waiting"} for ${t.asleep}` : "",
        tone: "error",
      })
    );
  };
  let g = col("P", 2, "Producer") + col("C", W - 154, "Consumer");
  const B = Math.min(62, (tall ? 340 : 440) / s.size - 6);
  const x0 = mid - (s.size * (B + 6) - 6) / 2;
  g += Draw.text({ x: mid, y: top + 12, t: "Buffer", anchor: "middle", cls: "big" });
  for (let i = 0; i < s.size; i++)
    g += Draw.cell({ k: id + "slot" + i, x: x0 + i * (B + 6), y: top + 30, w: B, h: B, cls: "loose" });
  s.buffer.forEach(
    (v, i) =>
      (g += Draw.cell({
        k: id + "item" + v,
        x: x0 + i * (B + 6),
        y: top + 30,
        w: B,
        h: B,
        t: v,
        cls: "huge",
        tone: s.touched === "buffer" && s.now === "P" && i === s.buffer.length - 1 ? "active" : "done",
      }))
  );
  ["empty", "mutex", "full"].forEach((name, i) => {
    const x = mid + (i - 1) * 104;
    const y = tall ? top + 112 : 150;
    g += Draw.cell({
      k: id + name,
      x: x - 32,
      y,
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
    g += Draw.text({ x, y: y + 70, t: name, anchor: "middle", cls: "dim" });
  });
  return Draw.pic(W, tall ? top + 194 : 270, g, "Producer, buffer and consumer");
};
