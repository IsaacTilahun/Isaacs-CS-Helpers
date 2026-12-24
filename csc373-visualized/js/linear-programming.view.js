/* The allowed region, its corners, and the line of equally good points. */
LinearProgramming.view = (s) => {
  const S = 420;
  const P = 34;
  const box = S - P - 8;
  const n = (v) => Math.round(v * 10) / 10;
  const X = (v) => P + (v / s.span) * box;
  const Y = (v) => S - P - (v / s.span) * box;
  // The region can go on forever. Cut it off outside the picture.
  const far = 3 * s.span;
  const region = [
    [1, 0, far],
    [0, 1, far],
  ].reduce(LinearProgramming.clip, s.poly);
  const lineAt = (a, b, c) => {
    const D = s.span * 4;
    const l = Math.hypot(a, b);
    const x = (a * c) / (l * l);
    const y = (b * c) / (l * l);
    const u = [-b / l, a / l];
    const q = (k) =>
      `${n(P + ((x + k * D * u[0]) / s.span) * box)} ${n(S - P - ((y + k * D * u[1]) / s.span) * box)}`;
    return `M${q(-1)}L${q(1)}`;
  };
  let g = `<clipPath id="lp-box"><rect x="${P}" y="8" width="${box}" height="${box}"/></clipPath>`;
  g += `<path data-k="region" clip-path="url(#lp-box)" d="M${region
    .map((p) => `${n(X(p[0]))} ${n(Y(p[1]))}`)
    .join("L")}Z" fill="var(--done)" stroke="var(--strong)" stroke-width="2"/>`;
  s.used.forEach(
    ([a, b, c], i) =>
      (g += `<path data-k="r${i}" clip-path="url(#lp-box)" d="${lineAt(a, b, c)}" fill="none" stroke="${
        i === s.fresh ? "var(--strong)" : "var(--ink-2)"
      }" stroke-width="${i === s.fresh ? 3 : 1.25}"/>`)
  );
  g += `<path d="M${P} 8V${S - P}H${P + box}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;
  const step =
    [1, 10, 100, 1000, 1e4, 1e5].flatMap((q) => [q, 2 * q, 5 * q]).find((q) => s.span / q <= 8) || 1e6;
  for (let v = 0; v <= s.span; v += step)
    g +=
      Draw.text({ x: X(v), y: S - P + 16, t: v, anchor: "middle", cls: "dim small" }) +
      (v ? Draw.text({ x: P - 8, y: Y(v), t: v, anchor: "end", cls: "dim small" }) : "");
  g +=
    Draw.text({ x: P + box - 6, y: S - P - 12, t: "x", anchor: "end", cls: "big mono" }) +
    Draw.text({ x: P + 8, y: 18, t: "y", cls: "big mono" });
  if (s.at) {
    const v = s.goal[0] * s.at[0] + s.goal[1] * s.at[1];
    g += `<path data-k="goal" clip-path="url(#lp-box)" d="${lineAt(
      ...s.goal,
      v
    )}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="8 6"/>`;
    s.poly.forEach((p, i) => {
      if (p[0] <= s.span && p[1] <= s.span) {
        const on = p[0] === s.at[0] && p[1] === s.at[1];
        const twin = s.tie && p[0] === s.tie[0] && p[1] === s.tie[1];
        g += `<circle data-k="c${i}" cx="${n(X(p[0]))}" cy="${n(Y(p[1]))}" r="${on ? 10 : 6}" fill="${
          on || twin ? "var(--strong)" : "var(--page)"
        }" stroke="${on || twin ? "var(--strong)" : "var(--ink)"}" stroke-width="2"/>`;
      }
    });
  }
  const r2 = (v) => Math.round(v * 100) / 100;
  const T = LinearProgramming.term;
  const rows = s.rules.map(([a, b, c], i) => ({
    k: "l" + i,
    tone: i === s.fresh ? "active" : i < s.used.length ? "" : "mute",
    cells: [`${T(a, b)} \u2264 ${c}`],
  }));
  return (
    Draw.pic(S, S, g, "Allowed region", 0.76) +
    `<div class="side" data-k="side">${Draw.panel(
      "Limits",
      Draw.table({ cols: ["x \u2265 0, y \u2265 0"], rows }),
      { k: "limits" }
    )}${
      s.at
        ? Draw.panel(
            "",
            Draw.facts([
              [
                T(...s.goal),
                {
                  t: s.endless ? "no limit" : r2(s.goal[0] * s.at[0] + s.goal[1] * s.at[1]),
                  tone: s.endless ? "error" : "active",
                },
              ],
            ]),
            { k: "value" }
          )
        : ""
    }</div>`
  );
};
