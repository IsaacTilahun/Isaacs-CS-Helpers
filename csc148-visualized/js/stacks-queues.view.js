/* A stack standing up, and a queue lying down. */
StacksQueues.view = (s) => {
  const B = 56, H = 40, most = Math.max(4, s.ops.filter((o) => o !== "-").length);
  const cap = Math.min(most, 9), SH = cap * (H + 4) + 60, QX = 200;
  let g = Draw.text({ x: 2, y: 12, t: "Stack", cls: "big" }) + Draw.text({ x: QX, y: 12, t: "Queue", cls: "big" });
  const floor = SH - 26;
  g += `<path d="M2 34V${floor}H${B + 14}V34" fill="none" stroke="var(--ink-2)" stroke-width="2"/>`;
  const tone = (x, side) => (s.took && s.took[side] === x.id ? "error" : x.id === s.hot ? "active" : "");
  s.stack.forEach((x, i) => (g += Draw.cell({ k: "s" + x.id, x: 8, y: floor - 4 - (i + 1) * (H + 4), w: B, h: H, t: x.t, tone: tone(x, 0) })));
  if (s.stack.length) g += Draw.text({ k: "top", x: B + 24, y: floor - 4 - s.stack.length * (H + 4) + H / 2, t: "top", cls: "dim" });
  g += `<path d="M${QX} 44H${QX + most * (B + 4) + 8}M${QX} ${56 + H}H${QX + most * (B + 4) + 8}" stroke="var(--ink-2)" stroke-width="2"/>`;
  s.queue.forEach((x, i) => (g += Draw.cell({ k: "q" + x.id, x: QX + 4 + i * (B + 4), y: 50, w: B, h: H, t: x.t, tone: tone(x, 1) })));
  g += Draw.text({ x: QX, y: 116, t: "front, leaves here", cls: "dim" });
  const chips = s.ops.map((o, i) => ({ k: "o" + i, t: o === "-" ? "remove" : `add ${o}`, tone: i === s.i ? (s.fail ? "error" : "active") : i < s.i ? "done" : "" }));
  const out = (l) => l.map((x) => ({ k: "x" + x.id, t: x.t }));
  return Draw.panel("", Draw.chips(chips), { k: "ops", w: 2000 }) + Draw.panel("", Draw.svg(QX + most * (B + 4) + 12, SH, g, { label: "A stack and a queue" }), { k: "pic", w: 2000 }) + Draw.panel("Out of the stack", Draw.chips(out(s.outS), "nothing yet"), { k: "outs", w: 300 }) + Draw.panel("Out of the queue", Draw.chips(out(s.outQ), "nothing yet"), { k: "outq", w: 300 });
};
