/* The call stack, newest on top, with each method's catch block. */
Exceptions.view = (s) => {
  const w = 300;
  const H = 88;
  let g = "";
  ["parse", "load", "main"].forEach((f, i) => {
    const y = 6 + i * H;
    const live = s.frames.includes(f) || (s.at === f && s.phase !== "return");
    const here = s.at === f;
    const c = s.rule[f];
    const tone = here ? (s.phase === "throw" || s.phase === "miss" ? "error" : "active") : live ? "" : "mute";
    const sub = f === "parse" ? "reads the file" : `catches ${c === "none" ? "nothing" : c}`;
    g += Draw.cell({
      k: f,
      x: 2,
      y,
      w,
      h: 68,
      t: [f + "()", sub],
      cls: "round" + (live ? "" : " loose"),
      tone,
    });
    if (f === "load")
      g += Draw.cell({
        k: "fin",
        x: w + 24,
        y: y + 14,
        w: 110,
        h: 40,
        t: "finally",
        tone: Draw.tone({ active: s.phase === "finally", done: s.ran.length }),
      });
  });
  const fly = s.flying
    ? Draw.panel("Exception on its way up", Draw.chips([{ k: "x", t: s.flying, tone: "error" }]), {
        k: "fly",
      })
    : Draw.panel(
        "Exception on its way up",
        Draw.chips([], s.handled ? `none, ${s.handled} handled it` : "none"),
        { k: "fly" }
      );
  return Draw.pic(440, 6 + 3 * H, g, "Call stack", 0.76) + fly;
};
