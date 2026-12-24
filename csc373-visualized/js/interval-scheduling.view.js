/* One bar per activity on a shared time line. */
/** Pixels per unit of time. The live controls need it to turn a drag into a time. */
IntervalScheduling.scale = (acts) => Math.max(12, Math.min(48, 396 / Math.max(...acts.map((a) => a.f))));
IntervalScheduling.view = (s) => {
  const end = Math.max(...s.acts.map((a) => a.f));
  const U = IntervalScheduling.scale(s.acts);
  const every = [1, 2, 5].find((q) => q * U >= 44) || 10;
  const H = 40;
  const L = 34;
  const W = L + end * U + 60;
  const bottom = s.acts.length * H + 6;
  let g = "";
  for (let t = 0; t <= end; t += every)
    g +=
      `<path d="M${L + t * U} 2V${bottom}" stroke="var(--line)"/>` +
      Draw.text({ x: L + t * U, y: bottom + 14, t, anchor: "middle", cls: "small dim" });
  s.acts.forEach((a, i) => {
    const now = a.name === s.now;
    const tone = Draw.tone({
      error: now && a.st === "out",
      active: now || a.name === s.clash,
      done: a.st === "in",
      mute: a.st === "out",
    });
    g += Draw.text({ x: 16, y: i * H + 22, t: a.name, anchor: "middle", cls: now ? "big" : "" });
    const w = (a.f - a.s) * U;
    const word = { in: "chosen", out: "skipped" }[a.st] || "";
    const narrow = w < 58; // a narrow bar has its word beside it
    if (narrow) g += Draw.text({ x: L + a.f * U + 6, y: i * H + 22, t: word, cls: "small" });
    g += Draw.cell({
      k: a.name,
      x: L + a.s * U,
      y: i * H + 6,
      w,
      h: 32,
      t: narrow ? "" : word,
      cls: s.better?.includes(a.name) ? "here" : a.st === "out" ? "loose" : "",
      tone,
    });
  });
  return (
    Draw.pic(W, bottom + 26, g, "Activities over time") +
    Draw.panel(
      "Chosen",
      Draw.chips(
        s.acts
          .filter((a) => a.st === "in")
          .map((a) => ({ k: a.name, t: a.name, tone: s.bad ? "error" : "done" })),
        "none yet"
      ),
      { k: "chosen", w: 2000 }
    )
  );
};
