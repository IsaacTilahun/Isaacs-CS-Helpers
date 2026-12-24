/* Each level of recursion is a row. Finished lists are tinted. */
RecursiveSorting.view = (s) => {
  const B = Math.max(44, Math.min(62, 700 / s.n));
  const GAP = 16;
  const rows = Math.max(...s.parts.map((p) => p.depth)) + 1;
  const H = 62;
  const x = (p, i) => 2 + (p.at + i) * (B + GAP);
  let g = "";
  for (const p of s.parts) {
    const hot = s.now.includes(p.id);
    p.items.forEach((it, i) => {
      const isPivot = s.pivot === it.id && hot;
      const isSplitting = hot && s.algo === "quick" && p.items.length > 1; // then only the pivot is marked
      const tone = Draw.tone({
        active: isSplitting ? isPivot : hot,
        done: !hot && p.state === "sorted",
        mute: !hot && p.state === "open",
      });
      const w = i < p.items.length - 1 ? B + GAP : B;
      g += Draw.cell({ k: `${p.id}-${it.id}`, x: x(p, i), y: 4 + p.depth * H, w, h: 42, t: it.v, tone });
    });
  }
  return (
    Draw.pic(s.n * (B + GAP), Math.max(4, rows) * H, g, "Levels of recursion") +
    (s.answer
      ? Draw.panel("Sorted", Draw.chips(s.answer.map((v, i) => ({ k: "a" + i, t: v, tone: "done" }))), {
          k: "answer",
          w: 2000,
        })
      : "")
  );
};
