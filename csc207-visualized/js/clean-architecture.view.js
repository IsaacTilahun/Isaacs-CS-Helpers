/*
 * One picture with two sets of arrows. "calls" shows who runs whom, step by
 * step. "names" shows which class mentions which, and that never changes.
 */
CleanArchitecture.view = (() => {
  const { LAYERS, CLASSES, DEPENDENCIES } = CleanArchitecture;
  const BOX_WIDTH = 132;
  const BOX_HEIGHT = 48;
  const COLUMN = 192;
  const ROW = 70;
  const LEFT = 14;
  const TOP = 46;
  const WIDTH = LEFT * 2 + COLUMN * 3 + BOX_WIDTH + 12;
  const HEIGHT = TOP + ROW * 4 + 6;

  const corner = (id) => ({ x: LEFT + 6 + CLASSES[id].layer * COLUMN, y: TOP + CLASSES[id].row * ROW });

  /** Between two boxes in the same column. */
  const verticalPath = (from, to) => {
    const isNeighbour = Math.abs(to.y - from.y) <= ROW;
    if (isNeighbour) {
      const x = from.x + BOX_WIDTH / 2;
      return to.y > from.y
        ? [
            [x, from.y + BOX_HEIGHT],
            [x, to.y],
          ]
        : [
            [x, from.y],
            [x, to.y + BOX_HEIGHT],
          ];
    }
    // Go around the box in between.
    const side = from.x + BOX_WIDTH;
    const y1 = from.y + BOX_HEIGHT / 2 + 10;
    const y2 = to.y + BOX_HEIGHT / 2;
    return [
      [side, y1],
      [side + 16, y1],
      [side + 16, y2],
      [side, y2],
    ];
  };

  /**
   * The corners of an arrow from a to b. `shift` moves both ends up or down,
   * so that arrows meeting at one box stay apart.
   */
  const path = (a, b, shift = 0, isReturn = false) => {
    const from = corner(a);
    const to = corner(b);
    if (from.x === to.x) return verticalPath(from, to);

    const goesRight = to.x > from.x;
    const x1 = goesRight ? from.x + BOX_WIDTH : from.x;
    const x2 = goesRight ? to.x : to.x + BOX_WIDTH;
    const y1 = from.y + BOX_HEIGHT / 2 + shift;
    const y2 = to.y + BOX_HEIGHT / 2 + shift;
    if (y1 === y2)
      return [
        [x1, y1],
        [x2, y2],
      ];

    const skipsColumns = Math.abs(CLASSES[a].layer - CLASSES[b].layer) > 1;
    if (skipsColumns) {
      // Travel in the gap above the lower row, with a lane of its own for returns.
      const lane = Math.max(from.y, to.y) - (shift ? (isReturn ? 5 : 13) : 9);
      const step = goesRight ? 1 : -1;
      const out = x1 + step * (shift ? 20 : 16);
      const back = x2 - step * (shift ? 11 : 16);
      return [
        [x1, y1],
        [out, y1],
        [out, lane],
        [back, lane],
        [back, y2],
        [x2, y2],
      ];
    }
    const middle = (x1 + x2) / 2 + (shift && goesRight ? -12 : 0);
    return [
      [x1, y1],
      [middle, y1],
      [middle, y2],
      [x2, y2],
    ];
  };

  /** Four calls meet at the interactor, so each gets its own height. */
  const shiftOf = ([from, to, kind]) => {
    if (to === "User") return -6;
    if (from === "User") return 6;
    if (to === "DAO") return 5;
    if (from === "DAO") return 14;
    if (to === "Interactor") return -14;
    return kind === "notify" ? 10 : -4;
  };

  const layers = LAYERS.map((name, i) => {
    const x = LEFT + i * COLUMN;
    return (
      `<rect x="${x - 4}" y="26" width="${BOX_WIDTH + 20}" height="${
        HEIGHT - 32
      }" fill="none" stroke="var(--line)"/>` +
      Draw.text({ x: x + 6 + BOX_WIDTH / 2, y: 13, t: name, anchor: "middle", cls: "small" })
    );
  }).join("");

  const boxes = (toneOf) =>
    Object.entries(CLASSES)
      .map(([id, { name, iface }]) =>
        Draw.cell({
          k: id,
          ...corner(id),
          w: BOX_WIDTH,
          h: BOX_HEIGHT,
          t: name,
          tone: toneOf(id),
          cls: iface ? "small loose" : "small",
        })
      )
      .join("");

  const drawCalls = (s) => {
    const keyOf = (move) => move.join(">");
    const arrow = (move, tone) =>
      Draw.wire({
        k: keyOf(move),
        pts: path(move[0], move[1], shiftOf(move), move[2] === "return"),
        arrow: true,
        tone,
        dash: move[2] === "return",
      });
    const now = s.move && keyOf(s.move);
    const earlier = new Map(s.trail.map((move) => [keyOf(move), move]));
    earlier.delete(now);

    const toneOf = (id) => {
      if (id === s.at) return s.outcome === "failure" ? "error" : "active";
      return CLASSES[id].iface && id !== s.via ? "mute" : "";
    };
    return (
      [...earlier.values()].map((move) => arrow(move, "done")).join("") +
      (s.move ? arrow(s.move, "active") : "") +
      boxes(toneOf)
    );
  };

  const drawNames = (s) => {
    const [caller, called] = s.move && s.move[2] !== "return" ? s.move : [];
    // Which mentions make the current call possible?
    const matters = ([a, b]) => {
      if (s.via) return b === s.via && (a === caller || a === called);
      return (a === caller && b === called) || (a === called && b === caller);
    };
    const lit = new Set(DEPENDENCIES.filter(matters).flatMap(([a, b]) => [a, b]));
    return (
      DEPENDENCIES.map((d) =>
        Draw.wire({
          k: d.join(">"),
          pts: path(d[0], d[1]),
          arrow: true,
          tone: matters(d) ? "active" : "",
          dash: d[2] === "implements",
        })
      ).join("") + boxes((id) => (lit.has(id) ? "active" : ""))
    );
  };

  return (s) => {
    const isCalls = s.show === "calls";
    const title = isCalls ? "Who calls whom" : "Who mentions whom";
    const note = isCalls
      ? "dashed arrows are returns"
      : "every arrow points inward; dashed arrows mean implements";
    const drawing = Draw.svg(WIDTH, HEIGHT, layers + (isCalls ? drawCalls(s) : drawNames(s)), {
      label: title,
      min: 0.94,
    });
    const screenTone = Draw.tone({ error: s.outcome === "failure", active: s.outcome });
    return (
      Draw.panel(title, drawing, { w: 2000, k: s.show, note }) +
      Draw.panel(
        "",
        Draw.facts([
          ["On screen", { t: s.screen, tone: screenTone }],
          ["Users in the file", Draw.some(s.users) || "none"],
        ]),
        { w: 2000, k: "facts" }
      )
    );
  };
})();
