/* The requests along the top, memory underneath. Clock gets a clock. */
PageReplacement.view = (s) => {
  const n = s.refs.length, U = 46;
  let r = "";
  s.refs.forEach((p, i) => {
    const seen = i < s.results.length, now = i === s.now && s.phase !== "end";
    r += Draw.cell({ k: "r" + i, x: 2 + i * U, y: 4, w: 40, h: 40, t: p, tone: now ? "active" : s.results[i] === "hit" ? "done" : "" });
    if (seen) r += Draw.text({ k: "o" + i, x: 22 + i * U, y: 60, t: s.results[i], anchor: "middle", cls: "small dim" });
  });
  const requests = Draw.panel("Requests", Draw.svg(n * U + 4, 72, r, { label: "Page requests", min: 0.7 }), { k: "refs", w: 2000 });

  const toneOf = (hot) => (!hot ? "" : s.phase === "evict" ? "error" : s.phase === "load" ? "active" : "done");
  let memory;
  if (s.policy === "arc") {
    const W = 110 + s.size * 118, B = 52;
    const row = (y, name, live, ghosts, k) => {
      let g = Draw.text({ x: 0, y: y - 18, t: name, cls: "dim" });
      const list = s.lists[live].slice().reverse(), gone = s.lists[ghosts].slice().reverse();
      for (let i = 0; i < s.size; i++) g += Draw.cell({ k: `${k}s${i}`, x: 2 + i * (B + 6), y, w: B, h: B, cls: "loose", tone: "mute" });
      list.forEach((p, i) => (g += Draw.cell({ k: "p" + p, x: 2 + i * (B + 6), y, w: B, h: B, t: p, cls: "huge", tone: toneOf(p === s.hot) })));
      gone.forEach((p, i) => (g += Draw.cell({ k: "p" + p, x: 74 + s.size * (B + 6) + i * 40, y: y + 8, w: 36, h: 36, t: p, cls: "loose", tone: p === s.hot && s.phase === "ghost" ? "active" : "" })));
      return g;
    };
    const g =
      Draw.text({ x: 0, y: 12, t: "In memory, newest first", cls: "big" }) + Draw.text({ x: 74 + s.size * (B + 6), y: 12, t: "Just evicted", cls: "big" }) +
      row(52, "Seen once", "t1", "b1", "a") + row(142, "Seen again", "t2", "b2", "b");
    memory = Draw.panel("", Draw.svg(W + 20, 198, g, { label: "ARC lists" }), { k: "mem", w: W + 20 }) + Draw.panel("", Draw.facts([["Target size of the top row", `${Math.round(s.target * 10) / 10} of ${s.size}`], ["Faults", s.faults]]), { k: "facts", w: 2000 });
  } else if (s.policy === "clock") {
    const C = 130, R = 86;
    let g = "";
    const spot = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / s.size; return [C + Math.cos(a) * R, C + Math.sin(a) * R, a]; };
    const [, , a] = spot(s.hand);
    g += `<g data-k="hand" style="transform:translate(${C}px,${C}px) rotate(${Math.round((a * 180) / Math.PI)}deg)"><path d="M0 0H44" stroke="var(--strong)" stroke-width="4"/><path d="M56 0L42 -8V8Z" fill="var(--strong)"/></g>`;
    for (let i = 0; i < s.size; i++) {
      const [x, y] = spot(i), f = s.frames[i];
      g += Draw.cell({ k: "f" + i, x: x - 27, y: y - 32, w: 54, h: 46, t: f ? f.page : "", cls: "huge" + (f ? "" : " loose"), tone: i === s.victim ? (s.sweep ? "active" : toneOf(true)) : "" });
      if (f) g += Draw.text({ k: "b" + i, x, y: y + 27, t: `bit ${f.bit}`, anchor: "middle", cls: "halo", tone: i === s.victim ? "active" : "" });
    }
    memory = Draw.panel("Memory", Draw.svg(2 * C, 2 * C, g, { label: "Clock of frames" }), { k: "mem", w: 2 * C }) + Draw.panel("", Draw.facts([["Faults", s.faults]]), { k: "facts" });
  } else {
    const B = 96;
    const note = (f) => (s.policy === "fifo" ? `loaded at ${f.loaded + 1}` : s.policy === "lru" ? `used at ${f.used + 1}` : f.next === null || f.next === Infinity ? "never again" : `next at ${f.next + 1}`);
    let g = "";
    for (let i = 0; i < s.size; i++) {
      const f = s.frames[i];
      g += Draw.cell({ k: "f" + i, x: 2 + i * (B + 14), y: 2, w: B, h: 64, t: f ? f.page : "", cls: "huge" + (f ? "" : " loose"), tone: i === s.victim ? toneOf(true) : "" });
      if (f) g += Draw.text({ k: "n" + i, x: 2 + i * (B + 14) + B / 2, y: 84, t: note(f), anchor: "middle", cls: "dim" });
    }
    memory = Draw.panel("Memory", Draw.svg(s.size * (B + 14), 98, g, { label: "Frames of memory" }), { k: "mem", w: s.size * (B + 14) }) + Draw.panel("", Draw.facts([["Faults", s.faults]]), { k: "facts" });
  }
  const compare = s.compare
    ? Draw.panel("Faults on these requests", Draw.table({ cols: s.compare.map((c) => PageReplacement.POLICIES[c.policy]), rows: [{ k: "c", cells: s.compare.map((c) => ({ t: c.faults, tone: c.policy === s.policy ? "done" : "" })) }] }), { k: "compare", w: 2000 })
    : "";
  return requests + memory + compare;
};
