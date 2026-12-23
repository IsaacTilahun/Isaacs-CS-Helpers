/* The list with the finished part tinted, and the claim being checked. */
LoopInvariant.view = (s) => {
  const B = 62, W = Math.max(s.list.length * B + 60, 440);
  let g = "";
  s.list.forEach((x, j) => (g += Draw.cell({ k: "a" + j, x: 2 + j * B, y: 4, w: B, h: 54, t: x, cls: "huge", tone: s.mid && j === s.i ? "active" : j < s.i ? "done" : "" })));
  g += Draw.text({ k: "i", x: 2 + s.i * B + (s.i < s.list.length ? B / 2 : 16), y: 76, t: `i = ${s.i}`, anchor: "middle", cls: "mono" });
  g += Draw.text({ x: 2, y: 128, t: s.name, cls: "mono big" }) + Draw.cell({ k: "v", x: 66, y: 104, w: 84, h: 48, t: s.v, cls: "huge", tone: s.mid ? "active" : s.done ? (s.ok ? "done" : "error") : "" });
  const verdict = s.ok ? "true" : s.mid ? "false for now" : "false";
  return Draw.pic(W, 158, g, "List") + Draw.panel("The invariant", Draw.table({ cols: ["claim", s.when.toLowerCase()], rows: [{ k: "claim", cells: [s.claim, { t: verdict, tone: s.ok ? "done" : s.mid ? "" : "error" }] }] }), { k: "claim", w: 2000 });
};
