/* The pattern in parts, and the text with each part's share of it. */
Regex.view = (s) => {
  const B = 50, W = Math.max(s.text.length * B + 4, 420);
  let x = 2, g = Draw.text({ x: 2, y: 10, t: "Pattern", cls: "dim" });
  const px = [];
  s.tokens.forEach((t, i) => {
    const w = Math.max(44, t.length * 11 + 20);
    px.push(x + w / 2);
    const tone = i === s.tok ? (s.bad ? "error" : "active") : i < s.used.length && s.result !== false ? "done" : "";
    g += Draw.cell({ k: "p" + i, x, y: 26, w, h: 44, t, cls: "mono", tone });
    x += w + 8;
  });
  const owner = [];
  let at = s.from;
  s.used.forEach((n, k) => { for (let j = 0; j < n; j++) owner[at++] = k; });
  g += Draw.text({ x: 2, y: 116, t: "Text", cls: "dim" });
  [...s.text].forEach((c, i) => {
    const mine = owner[i] !== undefined, now = mine && owner[i] === s.tok && !s.bad;
    const tone = s.bad && i === s.pos ? "error" : now ? "active" : mine || (s.result && i >= s.result[0] && i < s.result[1]) ? "done" : i < s.from ? "mute" : "";
    g += Draw.cell({ k: "t" + i, x: 2 + i * B, y: 132, w: B, h: 50, t: c === " " ? "\u2423" : c, cls: "mono huge", tone });
  });
  if (s.result === null) g += Draw.text({ k: "from", x: 2 + Math.min(s.from, s.text.length - 1) * B + B / 2, y: 198, t: "start", anchor: "middle", cls: "small dim" });
  return Draw.pic(Math.max(W, x), 210, g, "Pattern and text");
};
