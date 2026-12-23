/* One bar per activity on a shared time line. */
IntervalScheduling.view = (s) => {
  const end = Math.max(...s.acts.map((a) => a.f)), U = Math.min(48, 680 / end), H = 40, L = 34, W = L + end * U + 16, bottom = s.acts.length * H + 6;
  let g = "";
  for (let t = 0; t <= end; t += end > 14 ? 2 : 1) g += `<path d="M${L + t * U} 2V${bottom}" stroke="var(--line)"/>` + Draw.text({ x: L + t * U, y: bottom + 14, t, anchor: "middle", cls: "small dim" });
  s.acts.forEach((a, i) => {
    const now = a.name === s.now;
    const tone = now ? (a.st === "out" ? "error" : "active") : a.name === s.clash ? "active" : a.st === "in" ? "done" : a.st === "out" ? "mute" : "";
    g += Draw.text({ x: 16, y: i * H + 22, t: a.name, anchor: "middle", cls: now ? "big" : "" });
    g += Draw.cell({ k: a.name, x: L + a.s * U, y: i * H + 6, w: (a.f - a.s) * U, h: 32, t: a.st === "out" ? "skipped" : a.st === "in" ? "chosen" : "", cls: a.st === "out" ? "loose" : "", tone });
  });
  return Draw.pic(W, bottom + 26, g, "Activities over time") + Draw.panel("Chosen", Draw.chips(s.acts.filter((a) => a.st === "in").map((a) => ({ k: a.name, t: a.name, tone: s.bad ? "error" : "done" })), "none yet"), { k: "chosen", w: 2000 });
};
