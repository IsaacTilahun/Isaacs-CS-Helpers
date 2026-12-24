/* The auction on the left, observers on the right, messages in between. */
Observer.view = (s) => {
  // More than five observers get one line each instead of two.
  const W = 428; // narrow enough for a phone
  const OX = 276;
  const OW = 150;
  const slim = s.names.length > 5;
  const [OH, GAP] = slim ? [34, 8] : [64, 26];
  const H = Math.max(230, s.names.length * (OH + GAP) + (slim ? 48 : 24));
  const top = (H - (s.names.length * (OH + GAP) - GAP)) / 2;
  const oy = (name) => top + s.names.indexOf(name) * (OH + GAP);
  const ax = 2;
  const aw = 152;
  const ah = 122;
  const ay = (H - ah) / 2;
  const cy = H / 2;
  const m = s.message;

  let g = "";
  s.names.forEach((name) => {
    const y = oy(name) + OH / 2;
    const here = m && (m.to === name || m.from === name);
    if (here) return;
    if (s.list.includes(name))
      g += Draw.edge({
        k: "link" + name,
        x1: ax + aw,
        y1: cy,
        x2: OX,
        y2: y,
        tone: s.told.includes(name) ? "done" : "",
      });
  });
  if (m) {
    const name = m.to || m.from;
    const y = oy(name) + OH / 2;
    const ends = m.to ? { x1: ax + aw, y1: cy, x2: OX, y2: y } : { x1: OX, y1: y, x2: ax + aw, y2: cy };
    const envelope = m.text.length * 8.4 + 16;
    g += Draw.edge({ k: "msg" + name + m.text, ...ends, arrow: true, tone: "active" });
    g += Draw.cell({
      k: "envelope",
      x: (ends.x1 + ends.x2) / 2 - envelope / 2,
      y: (ends.y1 + ends.y2) / 2 - 15,
      w: envelope,
      h: 30,
      t: m.text,
      tone: "active",
    });
  }

  const hotA = s.changed || (m && m.from);
  g += Draw.cell({
    k: "auction",
    x: ax,
    y: ay,
    w: aw,
    h: ah,
    t: "",
    tone: Draw.tone({ error: s.rejected, active: hotA }),
  });
  g += Draw.text({ x: ax + 10, y: ay + 24, t: "Auction", cls: `big${hotA && !s.rejected ? " lit" : ""}` });
  g += Draw.text({
    x: ax + 10,
    y: ay + 54,
    t: `highest = ${s.bid}`,
    cls: `mono${hotA && !s.rejected ? " lit" : ""}`,
  });
  g += Draw.text({
    x: ax + 10,
    y: ay + 78,
    t: `observers: ${s.list.length}`,
    cls: `mono${hotA && !s.rejected ? " lit" : ""}`,
  });
  if (s.rejected) g += Draw.text({ x: ax + 10, y: ay + 102, t: `rejected ${s.rejected}`, cls: "mono" });
  s.names.forEach((name) => {
    const told = s.told.includes(name);
    const stale = (s.stale || []).includes(name);
    const hot = m && m.to === name;
    const sub = s.list.includes(name);
    const value = s.seen[name] === null ? "\u2013" : s.seen[name];
    const lit = hot ? " lit" : "";
    g += Draw.cell({
      k: "o" + name,
      x: OX,
      y: oy(name),
      w: OW,
      h: OH,
      t: "",
      tone: Draw.tone({ active: hot, done: told, error: stale }),
      cls: sub || hot ? "" : "loose",
    });
    g += Draw.text({ x: OX + 10, y: oy(name) + (slim ? OH / 2 : 21), t: name, cls: "big" + lit });
    g += slim
      ? Draw.text({ x: OX + OW - 12, y: oy(name) + OH / 2, t: value, anchor: "end", cls: "mono" + lit })
      : Draw.text({ x: OX + 10, y: oy(name) + 45, t: `last heard: ${value}`, cls: "mono" + lit });
  });
  if (slim)
    g += Draw.text({ x: OX + OW - 12, y: top - 14, t: "last heard", anchor: "end", cls: "small dim" });
  if (!s.names.length) g += Draw.text({ x: OX, y: cy, t: "no observers in this run", cls: "dim" });

  return (
    Draw.panel("Objects", Draw.svg(W, H, g, { label: "Auction and observers" }), {
      w: W,
      k: "objects",
      note: "a line means the auction holds a reference",
    }) +
    Draw.panel(
      "The auction's list",
      Draw.chips(
        s.list.map((n) => ({
          k: "li" + n,
          t: n,
          tone: Draw.tone({ active: (m && m.to === n) || s.hot === n, done: s.told.includes(n) }),
        })),
        "empty"
      ),
      { w: W, k: "list" }
    )
  );
};
