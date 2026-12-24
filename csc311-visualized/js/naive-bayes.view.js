/* The message on top, the two chances as bars, and what was learned about each word. */
NaiveBayes.view = (s) => {
  const W = 420;
  const LEFT = 62;
  const FULL = W - LEFT - 78; // the length of a bar at 100%
  const names = ["spam", "normal"];
  const bars = names
    .map((name, i) => {
      const y = 4 + i * 44;
      const p = s.share?.[i] ?? 0;
      return (
        Draw.text({ x: 0, y: y + 17, t: name, cls: "big" }) +
        `<rect x="${LEFT}" y="${y}" width="${FULL}" height="34" fill="none" stroke="var(--line)"/>` +
        Draw.cell({
          k: "bar" + name,
          x: LEFT,
          y,
          w: Math.max(1, Math.round(FULL * p)),
          h: 34,
          tone: i ? "bsoft" : "b",
        }) +
        Draw.text({ x: LEFT + FULL + 10, y: y + 17, t: s.share ? NaiveBayes.percent(p) : "?", cls: "big" })
      );
    })
    .join("");
  const chips = s.message.map((word, i) => ({ k: "w" + i, t: word, tone: i === s.now ? "active" : "" }));
  return (
    Draw.panel("New message", Draw.chips(chips), { k: "message", w: 2000 }) +
    Draw.pic(W, 88, bars, "Chance of spam and of normal", 0.78) +
    Draw.panel(
      "Chance of each word",
      Draw.table({
        cols: ["word", "in spam", "in normal"],
        rows: s.rows.map((r, i) => ({
          k: "r" + i,
          tone: i === s.now ? "active" : "",
          cells: [r.word, ...r.sums.map((sum) => sum.join(" / "))],
        })),
        empty: "no word used yet",
      }),
      { k: "words", note: s.extra ? "with 1 added to every count" : "" }
    ) +
    Draw.panel(
      "Learned from",
      Draw.table({
        cols: ["kind", "message"],
        rows: s.mails.map((mail, i) => ({
          k: "m" + i,
          cells: [{ t: mail.label, tone: mail.label === "spam" ? "b" : "bsoft" }, mail.words.join(" ")],
        })),
      }),
      { k: "mails" }
    )
  );
};
