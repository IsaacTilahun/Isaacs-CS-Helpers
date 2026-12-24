/*
 * Three pictures: a chart of every policy on the same requests, the memory of
 * the chosen policy, and a row of pages to click for the next request.
 */
PageReplacement.view = (() => {
  const { cell, text, svg, panel } = Draw;
  const { POLICIES } = PageReplacement;
  const BOX = 40;
  const GAP = 4;
  const ROW_LABELS = 94; // room on the left for the name of each row

  /** What just happened to the page in question. */
  const PHASE_TONE = { hit: "done", load: "active", evict: "error", ghost: "active" };

  /* ---- the chart: one row per policy, a square for a fault, a circle for a hit */
  const drawChart = (s) => {
    const NAMES = 66;
    const HEIGHT = 158;
    const count = Math.max(s.refs.length, 1);
    const column = Math.max(17, Math.min(40, 380 / count));
    const middleOf = (i) => NAMES + i * column + column / 2 - 2;
    const right = NAMES + s.refs.length * column;

    const highlight =
      s.now >= 0 && s.phase !== "end"
        ? `<rect data-k="now" width="${
            column - 4
          }" height="${HEIGHT}" fill="var(--active)" style="transform:translate(${
            NAMES + s.now * column
          }px,0px)"/>`
        : "";
    const requests = s.refs.map((page, i) =>
      text({
        k: "r" + i,
        x: middleOf(i),
        y: 14,
        t: page,
        anchor: "middle",
        cls: i > s.now ? "big dim" : "big",
      })
    );
    const mark = (result, x, y, colour) =>
      result === "fault"
        ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" style="fill:${colour};stroke:${colour}"/>`
        : `<circle cx="${x}" cy="${y}" r="5" fill="none" style="stroke:${colour}" stroke-width="1.5"/>`;

    const rows = Object.entries(POLICIES).map(([id, name], j) => {
      const y = 42 + j * 25;
      const look = id === s.policy ? { cls: "big", tone: "active" } : { cls: "dim" };
      const colour = id === s.policy ? "var(--strong)" : "var(--ink-2)";
      const results = s.all[id].slice(0, s.results.length);
      const faults = results.filter((result) => result === "fault").length;
      return (
        `<g data-k="${id}" class="cell plain"><rect x="-3" y="${y - 12}" width="${
          right + 50
        }" height="24"/>` +
        text({ x: 0, y, t: name, ...look }) +
        results.map((result, i) => mark(result, middleOf(i), y, colour)).join("") +
        text({ x: right + 36, y, t: faults, anchor: "end", ...look }) +
        `</g>`
      );
    });
    const total = text({ x: right + 36, y: 14, t: "faults", anchor: "end", cls: "small dim" });

    const drawing = highlight + requests.join("") + rows.join("") + total;
    return panel(
      "Requests",
      svg(NAMES + count * column + 44, HEIGHT, drawing, {
        label: "Hits and faults of every policy",
      }),
      { k: "chart", w: 2000, note: "square: fault, circle: hit. Click a policy to switch to it." }
    );
  };

  /* ---- FIFO, LRU and Optimal: a row of frames, and the number that decides who goes */
  const DECIDES = {
    fifo: { label: "Loaded at", when: (frame) => frame.loaded },
    lru: { label: "Last used at", when: (frame) => frame.used },
    opt: { label: "Next use at", when: (frame) => frame.next ?? Infinity },
  };

  /** The frame that would be thrown out if a new page came now, or -1. */
  const nextToGo = (s) => {
    const isFull = s.frames.every(Boolean);
    if (!isFull || s.phase === "evict" || s.phase === "end") return -1;
    const times = s.frames.map(DECIDES[s.policy].when);
    // Optimal throws out the page needed last. The others throw out the oldest.
    return times.indexOf(s.policy === "opt" ? Math.max(...times) : Math.min(...times));
  };

  const drawFrames = (s) => {
    const WIDTH = 74;
    const { label, when } = DECIDES[s.policy];
    const left = (i) => ROW_LABELS + i * (WIDTH + GAP);
    const middle = (i) => left(i) + WIDTH / 2;

    const frames = s.frames.map((frame, i) => {
      const tone = i === s.victim ? PHASE_TONE[s.phase] : "";
      const box = { k: "f" + i, x: left(i), y: 2, w: WIDTH, h: 48, tone };
      if (!frame) return cell({ ...box, cls: "huge loose" });
      const time = when(frame) === Infinity ? "never" : when(frame) + 1;
      return (
        cell({ ...box, t: frame.page, cls: "huge" }) +
        text({ k: "n" + i, x: middle(i), y: 66, t: time, anchor: "middle" })
      );
    });

    const next = nextToGo(s);
    const pointer =
      next < 0
        ? ""
        : `<g data-k="next" style="transform:translate(${middle(
            next
          )}px,0px)"><path d="M0 80L6 90H-6Z" fill="var(--ink-2)"/>` +
          text({ x: 0, y: 102, t: "next to go", anchor: "middle", cls: "small dim" }) +
          `</g>`;
    const labels = text({ x: 0, y: 26, t: "Page", cls: "dim" }) + text({ x: 0, y: 66, t: label, cls: "dim" });
    return panel(
      "Memory",
      svg(left(s.size), 112, labels + frames.join("") + pointer, { label: "Frames of memory" }),
      { k: "memory" }
    );
  };

  /* ---- Clock: frames in a circle, with a hand */
  const drawClock = (s) => {
    const radius = Math.max(70, s.size * 11.5);
    const centre = radius + 34;
    const angle = (i) => (2 * Math.PI * i) / s.size - Math.PI / 2;

    const frames = s.frames.map((frame, i) => {
      const x = centre + Math.cos(angle(i)) * radius - BOX / 2;
      const y = centre + Math.sin(angle(i)) * radius - 26;
      const empty = frame ? "" : " loose";
      const tone = i !== s.victim ? "" : s.sweep ? "active" : PHASE_TONE[s.phase];
      return (
        cell({ k: "f" + i, x, y, w: BOX, h: 34, t: frame ? frame.page : "", cls: "huge" + empty, tone }) +
        cell({
          k: "b" + i,
          x,
          y: y + 34,
          w: BOX,
          h: 19,
          t: !frame ? "" : s.sweep && i === s.victim ? "1 \u2192 0" : frame.bit,
          cls: "small" + empty,
          tone: frame?.bit ? "done" : "",
        })
      );
    });
    const degrees = Math.round((angle(s.hand) * 180) / Math.PI);
    const face = `<circle cx="${centre}" cy="${centre}" r="${radius}" fill="none" stroke="var(--line)"/>`;
    const hand =
      `<g data-k="hand" style="transform:translate(${centre}px,${centre}px) rotate(${degrees}deg)">` +
      `<path d="M0 0H26" stroke="var(--ink)" stroke-width="3"/><path d="M38 0L25 -6V6Z" fill="var(--ink)"/>` +
      `<circle r="4" fill="var(--ink)"/></g>`;
    return panel(
      "Memory",
      svg(2 * centre, 2 * centre, face + hand + frames.join(""), { label: "Frames around the clock" }),
      {
        k: "memory",
        note: "used bit below each page",
      }
    );
  };

  /* ---- ARC: each row is one list in memory, then the pages it remembers throwing out */
  const ARC_ROWS = [
    { y: 24, list: "t1", ghosts: "b1", about: "seen once", tone: "active", ghostTone: "done" },
    { y: 118, list: "t2", ghosts: "b2", about: "seen again", tone: "b", ghostTone: "bsoft" },
  ];

  const drawArcRow = (s, { y, list, ghosts, about, tone, ghostTone }) => {
    const inMemory = s.lists[list].slice().reverse(); // newest first
    const remembered = s.lists[ghosts].slice().reverse();
    const left = (i) => ROW_LABELS + i * (BOX + GAP);
    const ghostLeft = left(inMemory.length) + (inMemory.length ? 16 : 0);
    const isEvicted = (page) => page === s.hot && s.phase === "evict";

    const pages = inMemory.map((page, i) =>
      cell({
        k: "p" + page,
        x: left(i),
        y,
        w: BOX,
        h: BOX,
        t: page,
        cls: page === s.hot && !isEvicted(page) ? "huge dep" : "huge",
        tone: isEvicted(page) ? "error" : tone,
      })
    );
    const ghostPages = remembered.map((page, i) =>
      cell({
        k: "p" + page,
        x: ghostLeft + i * (BOX + GAP),
        y: y + 4,
        w: 36,
        h: 36,
        t: page,
        cls: "loose",
        tone: page === s.hot && s.phase === "ghost" ? "error" : ghostTone,
      })
    );
    const isEmpty = !pages.length && !ghostPages.length;
    return (
      text({ x: 0, y: y + 12, t: list.toUpperCase(), cls: "big" }) +
      text({ x: 0, y: y + 34, t: about, cls: "small dim" }) +
      pages.join("") +
      (ghostPages.length
        ? text({
            k: ghosts,
            x: ghostLeft,
            y: y - 12,
            t: `${ghosts.toUpperCase()}, thrown out`,
            cls: "small dim",
          })
        : "") +
      ghostPages.join("") +
      (isEmpty ? cell({ k: list + "none", x: left(0), y, w: BOX, h: BOX, cls: "loose", tone: "mute" }) : "")
    );
  };

  const drawArc = (s) => {
    const targetX = ROW_LABELS + s.target * (BOX + GAP) - GAP / 2;
    const target =
      `<g data-k="p" style="transform:translate(${targetX}px,0px)"><path d="M0 16V78" stroke="var(--ink)" stroke-width="2" fill="none"/>` +
      `<path d="M-6 85L0 75L6 85Z" fill="var(--ink)"/></g>` +
      `<g data-k="pt" style="transform:translate(${targetX + 12}px,0px)">` +
      text({
        x: 0,
        y: 85,
        t: `p = ${Math.round(s.target * 10) / 10}, the size ARC wants for T1`,
        cls: "small",
      }) +
      `</g>`;
    const width = Math.max(ROW_LABELS + 2 * s.size * (BOX + GAP) + 16, 420);
    const rows = ARC_ROWS.map((row) => drawArcRow(s, row)).join("");
    return panel("Lists", svg(width, 166, rows + target, { label: "The four lists of ARC" }), {
      k: "memory",
      note: "newest first",
    });
  };

  /* ---- the pages to click */
  const drawPages = (s) => {
    const PER_ROW = 10;
    const toneOf = (page) => {
      if (s.policy !== "arc") return s.frames.some((frame) => frame?.page === page) ? "active" : "";
      const row = ARC_ROWS.find(
        ({ list, ghosts }) => s.lists[list].includes(page) || s.lists[ghosts].includes(page)
      );
      if (!row) return "";
      return s.lists[row.list].includes(page) ? row.tone : row.ghostTone;
    };
    // Pages 0 to 9, and any others that were typed in.
    const pages = [...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, ...s.refs])].sort((a, b) => a - b);
    const cells = pages.map((page, i) => {
      const tone = toneOf(page);
      return cell({
        k: "pad" + page,
        x: 2 + (i % PER_ROW) * 42,
        y: 2 + Math.floor(i / PER_ROW) * 38,
        w: 36,
        h: 32,
        t: page,
        tone,
        cls: tone === "done" || tone === "bsoft" ? "loose" : "",
      });
    });
    const height = Math.ceil(pages.length / PER_ROW) * 38 - 2;
    return panel("Request a page", svg(418, height, cells.join(""), { label: "Pages to request" }), {
      k: "pad",
      w: 2000,
      note: "coloured pages are in memory",
    });
  };

  const drawMemory = { arc: drawArc, clock: drawClock, fifo: drawFrames, lru: drawFrames, opt: drawFrames };
  return (s) => drawPages(s) + drawMemory[s.policy](s) + drawChart(s);
})();
