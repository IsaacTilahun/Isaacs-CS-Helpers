/* Boxes inside boxes: the outermost wrapper is the one you talk to. */
Decorator.view = (s) => {
  // P is the gap at the sides, T above and U below. Many layers sit closer together.
  const n = s.layers.length;
  const max = Math.max(5, s.most);
  const [P, T, U] = max > 5 ? [14, 32, 8] : [24, 34, 34];
  const w0 = 150;
  const h0 = 62;
  const W = w0 + (max - 1) * 2 * P + 150;
  const H = h0 + (max - 1) * (T + U) + 6;
  const cx = (W - 150) / 2;
  const cy = 3 + (max - 1) * T + h0 / 2;
  let g = "";
  for (let i = n - 1; i >= 0; i--) {
    const w = w0 + i * 2 * P;
    const h = h0 + i * (T + U);
    const x = cx - w / 2 + 2;
    const y = cy - h0 / 2 - i * T;
    const on = i === s.at;
    const tone = Draw.tone({ active: on, done: s.totals[i] !== undefined });
    g += Draw.cell({ k: "l" + i, x, y, w, h, cls: "round", tone });
    g += Draw.text({
      k: "t" + i,
      x: x + w / 2,
      y: i ? y + 17 : y + h / 2,
      t: s.layers[i],
      anchor: "middle",
      cls: "big" + (on ? " lit" : ""),
    });
  }
  const answer = s.at === null ? n - 1 : s.at;
  if (s.totals[answer] !== undefined) {
    if (s.at !== null)
      g += Draw.text({
        k: "who",
        x: cx + w0 / 2 + (n - 1) * P + 20,
        y: cy - 24,
        t: `${s.layers[answer]} answers`,
        cls: "dim",
      });
    g += Draw.text({
      k: "price",
      x: cx + w0 / 2 + (n - 1) * P + 20,
      y: cy,
      t: Decorator.money(s.totals[answer]),
      cls: "big",
      tone: "active",
    });
  } else if (s.dir === "in")
    g += Draw.text({
      k: "price",
      x: cx + w0 / 2 + (n - 1) * P + 20,
      y: cy,
      t: "cost()?",
      cls: "big",
      tone: "active",
    });
  return Draw.pic(W, H, g, "Nested decorators");
};
