/* Each level of recursion is a row. Finished lists are tinted. */
RecursiveSorting.view = (s) => {
  const GAP = 14;
  const B = Math.max(42, Math.min(62, 488 / s.n - GAP));
  const rows = Math.max(...s.parts.map((p) => p.depth)) + 1;
  const H = 62;
  const x = (p, i) => 2 + (p.at + i) * (B + GAP);
  let g = "";
  for (const p of s.parts) {
    const hot = s.now.includes(p.id);
    if (s.filling && p.id === s.merging) {
      // The empty row that the last merge fills from the left.
      p.items.forEach((_, i) => {
        const item = s.filling.out[i];
        g += Draw.cell({
          k: item ? `${p.id}-${item.id}` : `gap${i}`,
          x: x(p, i),
          y: 4 + p.depth * H,
          w: i < p.items.length - 1 ? B + GAP : B,
          h: 42,
          t: item ? item.v : "",
          tone: item ? "done" : "",
        });
      });
      continue;
    }
    p.items.forEach((it, i) => {
      const isPivot = s.pivot === it.id && hot;
      const isSplitting = hot && s.algo === "quick" && p.items.length > 1; // then only the pivot is marked
      const isTaken = s.filling && hot && s.filling.out.some((other) => other.id === it.id);
      const isWaiting = s.filling && hot && !isTaken && !s.filling.fronts.includes(it.id);
      const tone = Draw.tone({
        active: isSplitting ? isPivot : hot && !isTaken && !isWaiting,
        done: !hot && p.state === "sorted",
        mute: isTaken || (!hot && p.state === "open"),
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
