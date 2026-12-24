/* Slots down the side for chaining, or in a row for probing. */
HashTable.view = (s) => {
  const chain = s.method === "chain";
  const n = s.size;
  const key = s.key;
  let g = "";
  let W;
  let H;
  const good = s.outcome === "ok" ? "active" : s.outcome === "missing" ? "error" : "active";
  if (chain) {
    const R = 40;
    const B = 56;
    W = 460;
    H = n * R + 6;
    s.slots.forEach((L, i) => {
      const y = 3 + i * R;
      g +=
        Draw.text({ x: 24, y: y + 18, t: i, anchor: "end", cls: "dim" }) +
        Draw.cell({ k: "s" + i, x: 36, y, w: 40, h: 36, tone: i === s.at ? "active" : "" });
      L.forEach((v, j) => {
        const x = 104 + j * (B + 24);
        g +=
          Draw.edge({
            k: `e${i}-${j}`,
            x1: j ? x - 24 : 76,
            y1: y + 18,
            x2: x - 2,
            y2: y + 18,
            arrow: true,
          }) +
          Draw.cell({
            k: "v" + v,
            x,
            y,
            w: B,
            h: 36,
            t: v,
            tone: i === s.at ? (v === key && s.outcome ? "active" : "done") : "",
          });
      });
      W = Math.max(W, 110 + L.length * (B + 24));
    });
  } else {
    const B = Math.max(64, Math.min(74, 740 / n));
    const hop = s.tried;
    W = n * B + 4;
    H = 116;
    const toneOf = (v, i) => {
      if (s.lost && v === key) return "error";
      if (i === s.at) return good;
      return hop.includes(i) ? "done" : "";
    };
    s.slots.forEach((v, i) => {
      const gone = v === HashTable.GONE;
      g += Draw.cell({
        k: "s" + i,
        x: 2 + i * B,
        y: 30,
        w: B,
        h: 54,
        t: gone ? "deleted" : v ?? "",
        cls: gone ? "loose" : "huge",
        tone: toneOf(v, i),
      });
      g += Draw.text({ x: 2 + (i + 0.5) * B, y: 100, t: i, anchor: "middle", cls: "dim" });
      const j = hop.indexOf(i);
      if (j > 0) {
        const p = hop[j - 1];
        if (p < i)
          g += Draw.edge({
            k: "h" + j,
            x1: 2 + (p + 0.6) * B,
            y1: 26,
            x2: 2 + (i + 0.4) * B,
            y2: 26,
            bend: -22,
            arrow: true,
            tone: "active",
          });
        else
          g += Draw.text({
            k: "wrap",
            x: 2 + 0.5 * B,
            y: 14,
            t: "back to 0",
            anchor: "middle",
            cls: "small",
            tone: "active",
          });
      }
    });
  }
  const what = s.op ? `${{ insert: "insert", find: "look for", delete: "delete" }[s.op]} ${key}` : null;
  return (
    Draw.panel(
      "",
      Draw.chips(what ? [{ k: "op", t: what, tone: s.lost ? "error" : "active" }] : [], "nothing running"),
      { k: "op", w: 2000 }
    ) + Draw.pic(W, H, g, "Hash table", 0.72)
  );
};
