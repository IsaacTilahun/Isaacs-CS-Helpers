/* Dependencies, the closure so far, and the tree of relations. */
Bcnf.view = (() => {
  const drawDependencies = (s) => {
    const toneOf = (i) => {
      if (s.lost?.includes(i)) return "error";
      if (i !== s.fd) return "";
      return s.phase === "decompose" ? "error" : "active";
    };
    const rows = s.fds.map((fd, i) => ({ k: "fd" + i, tone: toneOf(i), cells: [fd.from, "\u2192", fd.to] }));
    const table = rows.length
      ? Draw.table({ cols: ["This", "", "determines"], rows })
      : Draw.chips([], "none given");
    return Draw.panel("Dependencies", table, { k: "fds" });
  };

  const drawClosure = ({ attrs, closure, phase, added }) => {
    const toneOf = (letter) => {
      if (!closure?.set.includes(letter)) return "";
      return phase === "closure" && added.includes(letter) ? "active" : "done";
    };
    const letters = Draw.chips([...attrs].map((letter) => ({ k: letter, t: letter, tone: toneOf(letter) })));
    if (!closure) return Draw.panel("Closure", letters, { k: "closure" });
    return Draw.panel(`Closure of ${closure.of}`, letters, {
      k: "closure",
      note: `${closure.of}\u207a = ${closure.set}`,
    });
  };

  const drawTree = (s) => {
    const COLUMN = 122;
    const ROW = 84;
    const childrenOf = (r) => s.relations.filter((q) => q.parent === r.id);
    const { pos, width, depth } = Draw.layoutTree(s.relations[0], childrenOf);
    const W = Math.max(330, width * COLUMN + 10);
    const H = 64 + Math.max(depth, 1) * ROW;
    const margin = (W - width * COLUMN) / 2 + COLUMN / 2;
    const at = (r) => ({ x: margin + pos.get(r).x * COLUMN, y: 26 + pos.get(r).depth * ROW });

    const toneOf = (r) => {
      if (r.status === "violates") return "error";
      if (r.id === s.current) return "active";
      return { bcnf: "done", split: "mute" }[r.status] || "";
    };
    const edges = s.relations.flatMap((r) =>
      childrenOf(r).map((child) =>
        Draw.edge({
          k: "e" + child.id,
          x1: at(r).x,
          y1: at(r).y + 19,
          x2: at(child).x,
          y2: at(child).y - 21,
          arrow: true,
          t: child.via,
          tone: r.id === s.current ? "active" : "",
        })
      )
    );
    const boxes = s.relations.map((r) =>
      Draw.cell({
        k: "r" + r.id,
        x: at(r).x - 48,
        y: at(r).y - 19,
        w: 96,
        h: 38,
        t: r.attrs,
        tone: toneOf(r),
      })
    );
    const drawing = Draw.svg(W, H, edges.join("") + boxes.join(""), { label: "Decomposition tree" });
    return Draw.panel("Relations", drawing, { k: "tree", w: W });
  };

  return (s) => `${drawDependencies(s)}<div class="side" data-k="side">${drawClosure(s)}${drawTree(s)}</div>`;
})();
