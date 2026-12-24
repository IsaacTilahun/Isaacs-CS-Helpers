/* A stack standing up, and a queue lying down. */
StacksQueues.view = (s) => {
  // Past nine items the middle is folded away, so both ends stay in sight.
  const FULL = 9;
  let now = 0;
  let peak = 4;
  for (const o of s.ops) (now = Math.max(0, now + (o === "-" ? -1 : 1))), (peak = Math.max(peak, now));
  const B = 56;
  const H = 40;
  const most = Math.min(peak, FULL);
  const cap = most;
  const SH = cap * (H + 4) + 60;
  const QX = 200;
  let g =
    Draw.text({ x: 2, y: 12, t: "Stack", cls: "big" }) + Draw.text({ x: QX, y: 12, t: "Queue", cls: "big" });
  const floor = SH - 26;
  g += `<path d="M2 34V${floor}H${B + 14}V34" fill="none" stroke="var(--ink-2)" stroke-width="2"/>`;
  const tone = (x, side) => Draw.tone({ error: s.took && s.took[side] === x.id, active: x.id === s.hot });
  const down = Math.max(0, s.stack.length - FULL);
  const rest = down ? down + 1 : 0;
  s.stack.slice(rest).forEach(
    (x, i) =>
      (g += Draw.cell({
        k: "s" + x.id,
        x: 8,
        y: floor - 4 - (i + (rest ? 2 : 1)) * (H + 4),
        w: B,
        h: H,
        t: x.t,
        tone: tone(x, 0),
      }))
  );
  if (rest)
    g +=
      Draw.cell({
        k: "deep",
        x: 8,
        y: floor - 4 - (H + 4),
        w: B,
        h: H,
        t: `+${rest}`,
        cls: "loose",
        tone: "mute",
      }) + Draw.text({ x: B + 24, y: floor - 8 - H / 2, t: "more below", cls: "dim" });
  if (s.stack.length)
    g += Draw.text({
      k: "top",
      x: B + 24,
      y: floor - 4 - Math.min(FULL, s.stack.length) * (H + 4) + H / 2,
      t: "top",
      cls: "dim",
    });
  g += `<path d="M${QX} 44H${QX + most * (B + 4) + 8}M${QX} ${56 + H}H${
    QX + most * (B + 4) + 8
  }" stroke="var(--ink-2)" stroke-width="2"/>`;
  const long = s.queue.length > FULL;
  const skip = s.queue.length - FULL + 1;
  s.queue.forEach((x, i) => {
    if (long && i >= 4 && i < 4 + skip) return;
    g += Draw.cell({
      k: "q" + x.id,
      x: QX + 4 + (long && i > 4 ? i - skip + 1 : i) * (B + 4),
      y: 50,
      w: B,
      h: H,
      t: x.t,
      tone: tone(x, 1),
    });
  });
  if (long)
    g += Draw.cell({
      k: "mid",
      x: QX + 4 + 4 * (B + 4),
      y: 50,
      w: B,
      h: H,
      t: `+${skip}`,
      cls: "loose",
      tone: "mute",
    });
  g += Draw.text({ x: QX, y: 116, t: "front, leaves here", cls: "dim" });
  const chips = s.ops.map((o, i) => ({
    k: "o" + i,
    t: o === "-" ? "remove" : `add ${o}`,
    tone: i === s.i ? (s.fail ? "error" : "active") : i < s.i ? "done" : "",
  }));
  const out = (l) => l.map((x) => ({ k: "x" + x.id, t: x.t }));
  return (
    Draw.panel("", Draw.chips(chips), { k: "ops", w: 2000 }) +
    Draw.panel("", Draw.svg(QX + most * (B + 4) + 12, SH, g, { label: "A stack and a queue" }), {
      k: "pic",
      w: 2000,
    }) +
    Draw.panel("Out of the stack", Draw.chips(out(s.outS), "nothing yet"), { k: "outs", w: 300 }) +
    Draw.panel("Out of the queue", Draw.chips(out(s.outQ), "nothing yet"), { k: "outq", w: 300 })
  );
};
