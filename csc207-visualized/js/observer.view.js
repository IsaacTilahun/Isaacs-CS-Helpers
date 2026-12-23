/* The auction on the left, observers on the right, messages in between. */
Observer.view = (s) => {
  const W = 700, OX = 500, OW = 180, OH = 64, GAP = 26;
  const H = Math.max(230, s.names.length * (OH + GAP) + 24);
  const top = (H - (s.names.length * (OH + GAP) - GAP)) / 2;
  const oy = (name) => top + s.names.indexOf(name) * (OH + GAP);
  const ax = 16, aw = 184, ah = 122, ay = (H - ah) / 2, cy = H / 2;
  const m = s.message;

  let g = "";
  s.names.forEach((name) => {
    const y = oy(name) + OH / 2, here = m && (m.to === name || m.from === name);
    if (here) return;
    if (s.list.includes(name)) g += Draw.edge({ k: "link" + name, x1: ax + aw, y1: cy, x2: OX, y2: y, tone: s.told.includes(name) ? "done" : "" });
  });
  if (m) {
    const name = m.to || m.from, y = oy(name) + OH / 2;
    const ends = m.to ? { x1: ax + aw, y1: cy, x2: OX, y2: y } : { x1: OX, y1: y, x2: ax + aw, y2: cy };
    g += Draw.edge({ k: "msg" + name + m.text, ...ends, arrow: true, tone: "active" });
    g += Draw.cell({ k: "envelope", x: (ends.x1 + ends.x2) / 2 - 86, y: (ends.y1 + ends.y2) / 2 - 15, w: 172, h: 30, t: m.text, tone: "active" });
  }

  const hotA = s.changed || (m && m.from);
  g += Draw.cell({ k: "auction", x: ax, y: ay, w: aw, h: ah, t: "", tone: s.rejected ? "error" : hotA ? "active" : "" });
  g += Draw.text({ x: ax + 14, y: ay + 24, t: "Auction", cls: `big${hotA && !s.rejected ? " lit" : ""}` });
  g += Draw.text({ x: ax + 14, y: ay + 54, t: `highest = ${s.bid}`, cls: `mono${hotA && !s.rejected ? " lit" : ""}` });
  g += Draw.text({ x: ax + 14, y: ay + 78, t: `observers: ${s.list.length}`, cls: `mono${hotA && !s.rejected ? " lit" : ""}` });
  if (s.rejected) g += Draw.text({ x: ax + 14, y: ay + 102, t: `rejected ${s.rejected}`, cls: "mono" });
  s.names.forEach((name) => {
    const told = s.told.includes(name), stale = (s.stale || []).includes(name), hot = m && m.to === name, sub = s.list.includes(name);
    const value = s.seen[name] === null ? "\u2013" : s.seen[name], lit = hot ? " lit" : "";
    g += Draw.cell({ k: "o" + name, x: OX, y: oy(name), w: OW, h: OH, t: "", tone: hot ? "active" : told ? "done" : stale ? "error" : "", cls: sub || hot ? "" : "loose" });
    g += Draw.text({ x: OX + 14, y: oy(name) + 21, t: name, cls: "big" + lit });
    g += Draw.text({ x: OX + 14, y: oy(name) + 45, t: `last heard: ${value}`, cls: "mono" + lit });
  });
  if (!s.names.length) g += Draw.text({ x: OX, y: cy, t: "no observers in this run", cls: "dim" });

  return (
    Draw.panel("Objects", Draw.svg(W, H, g, { label: "Auction and observers" }), { w: W, k: "objects", note: "a line means the auction holds a reference" }) +
    Draw.panel("The auction's list", Draw.chips(s.list.map((n) => ({ k: "li" + n, t: n, tone: (m && m.to === n) || s.hot === n ? "active" : s.told.includes(n) ? "done" : "" })), "empty"), { w: W, k: "list" })
  );
};
