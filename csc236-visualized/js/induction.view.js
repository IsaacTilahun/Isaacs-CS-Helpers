/* The board, with a heavy line around every piece. */
Induction.view = (s) => {
  const B = s.size === 8 ? 46 : s.size === 4 ? 70 : 100;
  const W = s.size * B + 6;
  let g = "";
  let l = "";
  for (let r = 0; r < s.size; r++)
    for (let c = 0; c < s.size; c++) {
      const t = s.tile[r][c];
      const hole = r === s.hole[0] && c === s.hole[1];
      g += Draw.cell({
        k: `${r}-${c}`,
        x: 3 + c * B,
        y: 3 + r * B,
        w: B,
        h: B,
        cls: t ? "flat" : "thin",
        t: hole ? "\u2715" : "",
        tone: hole ? "" : Draw.tone({ active: s.fresh.includes(t), done: t, error: s.stuck }),
      });
      const edge = (a, b) => a !== b && (a || b);
      if (c + 1 < s.size && edge(t, s.tile[r][c + 1])) l += `M${3 + (c + 1) * B} ${3 + r * B}v${B}`;
      if (r + 1 < s.size && edge(t, s.tile[r + 1][c])) l += `M${3 + c * B} ${3 + (r + 1) * B}h${B}`;
    }
  let q = "";
  for (let i = 0; i <= s.size; i += s.box) q += `M${3 + i * B} 3v${s.size * B}M3 ${3 + i * B}h${s.size * B}`;
  g += `<path data-k="pieces" d="${
    l || "M0 0"
  }" fill="none" stroke="var(--strong)" stroke-width="2.5"/><path data-k="quarters" d="${q}" fill="none" stroke="var(--ink)" stroke-width="${
    s.box < s.size ? 3.5 : 2.5
  }"/>`;
  return (
    Draw.pic(W, W, g, `${s.size} by ${s.size} board`) +
    Draw.panel(
      "",
      Draw.facts([
        ["n", s.k],
        ["Pieces so far", s.count],
      ]),
      { k: "facts" }
    )
  );
};
