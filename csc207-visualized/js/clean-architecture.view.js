/*
 * One picture with two sets of arrows. "calls" shows who runs whom, step by
 * step. "names" shows which class mentions which, and that never changes.
 */
CleanArchitecture.view = (() => {
  const { LAYERS, CLASSES, DEPENDENCIES } = CleanArchitecture;
  /*
   * Everything is worked out as if the layers ran left to right. On a phone they
   * run top to bottom, which is the same picture with x and y swapped.
   */
  const WIDE = { isTall: false, BOX_WIDTH: 132, BOX_HEIGHT: 48, COLUMN: 192, ROW: 70, LEFT: 14, TOP: 46 };
  const TALL = { isTall: true, BOX_WIDTH: 48, BOX_HEIGHT: 84, COLUMN: 104, ROW: 106, LEFT: 22, TOP: 12 };

  const draw = (s, { isTall, BOX_WIDTH, BOX_HEIGHT, COLUMN, ROW, LEFT, TOP }) => {
    const prefix = isTall ? "tall-" : ""; // both pictures are on the page, so the names must differ
    const LENGTH = LEFT + 6 + COLUMN * 3 + BOX_WIDTH + 14;
    const DEPTH = TOP + ROW * 4 + (isTall ? -12 : 6);
    const swap = ([x, y]) => (isTall ? [y, x] : [x, y]);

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
      return isTall
        ? `<rect x="2" y="${x - 20}" width="${DEPTH - 4}" height="${
            BOX_WIDTH + 34
          }" fill="none" stroke="var(--line)"/>` + Draw.text({ x: 10, y: x - 6, t: name, cls: "small halo" })
        : `<rect x="${x - 4}" y="26" width="${BOX_WIDTH + 20}" height="${
            DEPTH - 32
          }" fill="none" stroke="var(--line)"/>` +
            Draw.text({ x: x + 6 + BOX_WIDTH / 2, y: 13, t: name, anchor: "middle", cls: "small" });
    }).join("");

    const boxes = (toneOf) =>
      Object.entries(CLASSES)
        .map(([id, { name, iface }]) => {
          const [x, y] = swap([corner(id).x, corner(id).y]);
          const [w, h] = swap([BOX_WIDTH, BOX_HEIGHT]);
          return Draw.cell({
            k: prefix + id,
            x,
            y,
            w,
            h,
            t: name,
            tone: toneOf(id),
            cls: iface ? "small loose" : "small",
          });
        })
        .join("");

    const drawCalls = () => {
      const keyOf = (move) => move.join(">");
      const arrow = (move, tone) =>
        Draw.wire({
          k: prefix + keyOf(move),
          pts: path(move[0], move[1], shiftOf(move), move[2] === "return").map(swap),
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

    const drawNames = () => {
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
            k: prefix + d.join(">"),
            pts: path(d[0], d[1]).map(swap),
            arrow: true,
            tone: matters(d) ? "active" : "",
            dash: d[2] === "implements",
          })
        ).join("") + boxes((id) => (lit.has(id) ? "active" : ""))
      );
    };

    const [width, height] = swap([LENGTH, DEPTH]);
    return Draw.svg(width, height, layers + (s.show === "calls" ? drawCalls() : drawNames()), {
      label: s.show === "calls" ? "Who calls whom" : "Who mentions whom",
      min: isTall ? 0.8 : 0.94,
    });
  };

  return (s) => {
    const isCalls = s.show === "calls";
    const title = isCalls ? "Who calls whom" : "Who mentions whom";
    const note = isCalls
      ? "dashed arrows are returns"
      : "no arrow points outward; dashed arrows mean implements";
    const drawing = `<div class="on-wide" data-k="wide">${draw(s, WIDE)}</div><div class="on-phone" data-k="tall">${draw(s, TALL)}</div>`;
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
