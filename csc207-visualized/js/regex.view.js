/* The pattern in parts, and the text with each part's share of it. */
Regex.view = (s) => {
  const B = 50;
  const W = Math.max((s.text.length + 1) * B + 4, 420); // room for a start past the last letter
  let x = 2;
  let g = Draw.text({ x: 2, y: 10, t: "Pattern", cls: "dim" });
  const px = [];
  s.tokens.forEach((t, i) => {
    const w = Math.max(44, t.length * 11 + 20);
    px.push(x + w / 2);
    const tone =
      i === s.tok ? (s.bad ? "error" : "active") : i < s.used.length && s.result !== false ? "done" : "";
    g += Draw.cell({ k: "p" + i, x, y: 26, w, h: 44, t, cls: "mono", tone });
    x += w + 8;
  });
  const owner = [];
  let at = s.from;
  s.used.forEach((n, k) => {
    for (let j = 0; j < n; j++) owner[at++] = k;
  });
  g += Draw.text({ x: 2, y: 116, t: "Text", cls: "dim" });
  [...s.text].forEach((c, i) => {
    const mine = owner[i] !== undefined;
    const now = mine && owner[i] === s.tok && !s.bad;
    const tone = Draw.tone({
      error: s.bad && i === s.pos,
      active: now,
      done: mine || (s.result && i >= s.result[0] && i < s.result[1]),
      mute: i < s.from,
    });
    g += Draw.cell({
      k: "t" + i,
      x: 2 + i * B,
      y: 132,
      w: B,
      h: 50,
      t: c === " " ? "\u2423" : c,
      cls: "mono huge",
      tone,
    });
  });
  if (s.result === null)
    g += Draw.text({
      k: "from",
      x: 2 + s.from * B + B / 2,
      y: 198,
      t: "start",
      anchor: "middle",
      cls: "small dim",
    });
  return Draw.pic(Math.max(W, x), 210, g, "Pattern and text");
};
