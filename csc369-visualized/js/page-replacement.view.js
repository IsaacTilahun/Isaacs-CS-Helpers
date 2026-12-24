/* Every policy on the same requests, the memory of the chosen one, and a pad
   for requesting the next page. */
PageReplacement.view = (s) => {
  const { cell, text, svg, panel } = Draw, end = s.phase === "end";
  const seen = s.results.length, U = 40, X = 78, n = Math.max(s.refs.length, 1);

  /* One row per policy: a filled mark is a fault, a hollow one a hit. */
  const chart = () => {
    let g = "";
    if (s.now >= 0 && !end) g += `<rect data-k="now" x="0" y="0" width="${U - 4}" height="158" fill="var(--done)" style="transform:translate(${X + s.now * U}px,0px)"/>`;
    s.refs.forEach((p, i) => (g += text({ k: "r" + i, x: X + i * U + U / 2 - 2, y: 14, t: p, anchor: "middle", cls: i > s.now ? "big dim" : "big" })));
    Object.entries(PageReplacement.POLICIES).forEach(([id, name], j) => {
      const y = 42 + j * 25, on = id === s.policy, W = X + s.refs.length * U + 50, marks = s.all[id].slice(0, seen);
      g += `<g data-k="${id}" class="cell plain" data-set="policy=${id}" tabindex="0" role="button" aria-label="Switch to ${name}"><rect x="-3" y="${y - 12}" width="${W}" height="24"/>`;
      g += text({ x: 0, y, t: name, cls: on ? "big" : "dim", tone: on ? "active" : "" });
      marks.forEach((m, i) => {
        const cx = X + i * U + U / 2 - 2, c = on ? "var(--strong)" : "var(--ink-2)";
        g += m === "fault" ? `<rect class="mark" x="${cx - 5}" y="${y - 5}" width="10" height="10" style="fill:${c};stroke:${c}"/>` : `<circle class="mark" cx="${cx}" cy="${y}" r="5" fill="none" style="stroke:${c}" stroke-width="1.5"/>`;
      });
      g += text({ x: W - 14, y, t: marks.filter((m) => m === "fault").length, anchor: "end", cls: on ? "big" : "dim", tone: on ? "active" : "" }) + "</g>";
    });
    g += text({ x: X + s.refs.length * U + 36, y: 14, t: "faults", anchor: "end", cls: "small dim" });
    return panel("Requests", svg(X + n * U + 50, 158, g, { label: "Hits and faults of every policy", min: 0.72 }), { k: "chart", w: 2000, note: "square: fault, circle: hit" });
  };

  const live = { hit: "done", load: "active", evict: "error", ghost: "active" }[s.phase] || "";
  const B = 44, G = 6;
  let memory;

  if (s.policy === "arc") {
    /* Each row is one list: in memory on the left, newest first, then the
       numbers it remembers. Evicting moves a page across the gap. */
    const L = s.lists, x0 = 104, w = x0 + 2 * s.size * (B + G) + 34;
    const row = (y, live1, ghosts, name, about, tone, soft) => {
      let g = text({ x: 0, y: y + 12, t: name, cls: "huge" }) + text({ x: 0, y: y + 34, t: about, cls: "small dim" });
      const a = L[live1].slice().reverse(), b = L[ghosts].slice().reverse(), gx = x0 + a.length * (B + G) + (a.length ? 28 : 0);
      a.forEach((p, i) => (g += cell({ k: "p" + p, x: x0 + i * (B + G), y, w: B, h: B, t: p, cls: "huge" + (p === s.hot && s.phase !== "evict" ? " dep" : ""), tone: p === s.hot && s.phase === "evict" ? "error" : tone })));
      if (b.length) g += text({ k: ghosts, x: gx, y: y - 12, t: ghosts.toUpperCase(), tone: tone === "b" ? "b" : "active" });
      b.forEach((p, i) => (g += cell({ k: "p" + p, x: gx + i * (B + G), y: y + 4, w: 36, h: 36, t: p, cls: "loose", tone: p === s.hot && s.phase === "ghost" ? "error" : soft })));
      if (!a.length && !b.length) g += cell({ k: name + "none", x: x0, y, w: B, h: B, cls: "loose", tone: "mute" });
      return g;
    };
    const px = x0 + s.target * (B + G) - G / 2;
    const g =
      row(24, "t1", "b1", "T1", "seen once", "active", "done") + row(118, "t2", "b2", "T2", "seen again", "b", "bsoft") +
      `<g data-k="p" style="transform:translate(${px}px,0px)"><path d="M0 16V78" stroke="var(--ink)" stroke-width="2" fill="none"/>` + `<path d="M-6 85L0 75L6 85Z" fill="var(--ink)"/></g>` +
      `<g data-k="pt" style="transform:translate(${px + 12}px,0px)">${text({ x: 0, y: 85, t: `p = ${Math.round(s.target * 10) / 10}`, cls: "mono" })}</g>`;
    memory = panel("Lists", svg(w, 166, g, { label: "The four lists of ARC" }), { k: "mem", note: "newest first" });
  } else if (s.policy === "clock") {
    const C = 104, R = 70;
    const spot = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / s.size; return [C + Math.cos(a) * R, C + Math.sin(a) * R, a]; };
    let g = `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="var(--line)" stroke-width="1.25"/>`;
    g += `<g data-k="hand" style="transform:translate(${C}px,${C}px) rotate(${Math.round((spot(s.hand)[2] * 180) / Math.PI)}deg)"><path d="M0 0H26" stroke="var(--ink)" stroke-width="3"/><path d="M38 0L25 -6V6Z" fill="var(--ink)"/><circle r="4" fill="var(--ink)"/></g>`;
    for (let i = 0; i < s.size; i++) {
      const [x, y] = spot(i), f = s.frames[i], hot = i === s.victim;
      g += cell({ k: "f" + i, x: x - 22, y: y - 26, w: B, h: 34, t: f ? f.page : "", cls: "huge" + (f ? "" : " loose"), tone: hot ? (s.sweep ? "active" : live) : "" });
      g += cell({ k: "b" + i, x: x - 22, y: y + 8, w: B, h: 19, t: f ? f.bit : "", cls: "small" + (f ? "" : " loose"), tone: f && f.bit ? "done" : "" });
    }
    memory = panel("Memory", svg(2 * C, 2 * C, g, { label: "Frames around the clock" }), { k: "mem", note: "used bit below each page" });
  } else {
    /* The number that decides who goes, and who that would be right now. */
    const rank = (f) => (s.policy === "fifo" ? f.loaded : s.policy === "lru" ? f.used : f.next === null || f.next === Infinity ? -999 : -f.next);
    const full = s.frames.every(Boolean), next = full && !["evict", "end"].includes(s.phase) ? s.frames.reduce((b, f, i) => (rank(f) < rank(s.frames[b]) ? i : b), 0) : -1;
    const says = { fifo: "Loaded at", lru: "Last used at", opt: "Next use at" }[s.policy], W = 74, x0 = 104;
    let g = text({ x: 0, y: 26, t: "Page", cls: "dim" }) + text({ x: 0, y: 66, t: says, cls: "dim" });
    for (let i = 0; i < s.size; i++) {
      const f = s.frames[i], x = x0 + i * (W + G);
      g += cell({ k: "f" + i, x, y: 2, w: W, h: 48, t: f ? f.page : "", cls: "huge" + (f ? "" : " loose"), tone: i === s.victim ? live : "" });
      const v = !f ? "" : s.policy === "fifo" ? f.loaded + 1 : s.policy === "lru" ? f.used + 1 : f.next === null || f.next === Infinity ? "never" : f.next + 1;
      if (f) g += text({ k: "n" + i, x: x + W / 2, y: 66, t: v, anchor: "middle" });
    }
    if (next >= 0) g += `<g data-k="next" style="transform:translate(${x0 + next * (W + G) + W / 2}px,0px)"><path d="M0 80L6 90H-6Z" fill="var(--ink-2)"/>${text({ x: 0, y: 102, t: "next to go", anchor: "middle", cls: "small dim" })}</g>`;
    memory = panel("Memory", svg(x0 + s.size * (W + G), 112, g, { label: "Frames of memory" }), { k: "mem" });
  }

  /* Request another page by clicking it. */
  const pad = () => {
    const where = (p) => {
      if (s.policy !== "arc") return s.frames.some((f) => f && f.page === p) ? "active" : "";
      const l = ["t1", "t2", "b1", "b2"].find((k) => s.lists[k].includes(p));
      return { t1: "active", t2: "b", b1: "done", b2: "bsoft" }[l] || "";
    };
    let g = "";
    for (let p = 0; p < 10; p++) g += cell({ k: "pad" + p, x: 2 + p * 42, y: 2, w: 36, h: 32, t: p, tone: where(p), cls: ["done", "bsoft"].includes(where(p)) ? "loose" : "" }).replace("<g ", `<g data-add="refs=${p}" tabindex="0" role="button" aria-label="Request page ${p}" `);
    return panel("Request a page", svg(418, 36, g, { label: "Pages 0 to 9" }), { k: "pad", w: 2000, note: "filled: in memory" });
  };
  return chart() + memory + pad();
};
