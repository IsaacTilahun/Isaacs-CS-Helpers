/* Either a pipe between two descriptor tables, or a growing process tree. */
ForkPipe.view = (() => {
  const drawProcessTree = (s) => {
    const kids = (p) => s.procs.filter((q) => q.parent === p.pid);
    const { pos, width } = Draw.layoutTree(s.procs[0], kids);
    const slots = 2 ** (s.forks - 1);
    const GX = 92;
    const GY = 86;
    const W = Math.max(slots * GX + 20, 230);
    const H = s.forks * GY + 62;
    const off = (W - width * GX) / 2 + GX / 2;
    const at = (p) => ({ x: off + pos.get(p).x * GX, y: 28 + pos.get(p).depth * GY });
    let g = "";
    for (const p of s.procs)
      for (const c of kids(p))
        g += Draw.edge({
          k: "e" + c.pid,
          x1: at(p).x,
          y1: at(p).y,
          x2: at(c).x,
          y2: at(c).y,
          r1: 18,
          r2: 20,
          arrow: true,
          t: c.born,
          tAt: 0.6,
          tone: s.active.includes(p.pid) && s.active.includes(c.pid) ? "active" : "",
        });
    for (const p of s.procs)
      g += Draw.cell({
        k: "p" + p.pid,
        x: at(p).x - 27,
        y: at(p).y - 17,
        w: 54,
        h: 34,
        t: p.pid,
        tone: Draw.tone({ active: s.active.includes(p.pid), done: s.printed.includes(p.pid) }),
      });
    return (
      Draw.panel("Process tree", Draw.svg(W, H, g, { label: `${s.procs.length} processes` }), {
        w: W,
        note: "edge number: which fork call",
      }) +
      `<div class="side" data-k="side">` +
      Draw.panel(
        "",
        Draw.facts([
          ["Processes", s.procs.length],
          ["Lines printed", s.printed.length],
        ]),
        { k: "facts" }
      ) +
      Draw.panel(
        "Printed by",
        Draw.chips(
          s.printed.map((p) => ({ k: "o" + p, t: p, tone: "done" })),
          "nothing yet"
        ),
        { k: "out" }
      ) +
      `</div>`
    );
  };

  const drawPipe = (s) => {
    const W = 488;
    const BW = 136;
    const RH = 31;
    const TOP = 62;
    const PX = 188;
    const PW = 112;
    const label = { "read end": "pipe, read", "write end": "pipe, write", terminal: "terminal" };
    const rowY = (fd) => TOP + fd * RH;
    const pipeY = { "write end": 62, buffer: 114, "read end": 166 };
    let g = "";
    const box = (p, x, k) => {
      if (!p)
        return Draw.text({
          k: k + "none",
          x: x + BW / 2,
          y: TOP + 40,
          t: "no child yet",
          anchor: "middle",
          cls: "dim",
        });
      const running = s.active === p.pid;
      const blocked = p.status.startsWith("blocked");
      let out = Draw.text({
        k: k + "t",
        x,
        y: 14,
        t: `${p.name}, pid ${p.pid}`,
        cls: "big",
        tone: running ? "active" : "",
      });
      out += Draw.text({
        k: k + "s",
        x,
        y: 36,
        t: p.status,
        tone: blocked && s.stuck ? "error" : "",
        cls: blocked && s.stuck ? "" : "dim",
      });
      const describe = (end, justClosed) => {
        if (end) return label[end];
        if (justClosed) return "closed";
        return p.status === "exited" ? "" : "\u2013";
      };
      for (let fd = 0; fd < 5; fd++) {
        const v = p.fds[fd];
        const hot = running && s.fd.includes(fd);
        out += Draw.cell({
          k: `${k}${fd}`,
          x,
          y: rowY(fd),
          w: BW,
          h: RH,
          align: "start",
          cls: "small",
          t: `${fd}\u00a0\u00a0${describe(v, hot)}`,
          tone: Draw.tone({ error: s.stuck && v === "write end", active: hot, mute: !v }),
        });
      }
      return out;
    };
    const left = 4;
    const right = W - BW - 4;
    if (s.child)
      g +=
        Draw.wire({
          k: "forked",
          arrow: true,
          pts: [
            [left + BW, 14],
            [right - 6, 14],
          ],
        }) + Draw.text({ k: "forkt", x: W / 2, y: 0, t: "fork", anchor: "middle", cls: "dim" });
    if (s.buffer !== null) {
      for (const [p, side] of [
        [s.parent, "L"],
        [s.child, "R"],
      ]) {
        if (!p) continue;
        for (const [fd, end] of Object.entries(p.fds)) {
          if (end === "terminal") continue;
          const y1 = rowY(+fd) + RH / 2;
          const y2 = pipeY[end] + 17;
          const x1 = side === "L" ? left + BW : right;
          const x2 = side === "L" ? PX : PX + PW;
          const writes = end === "write end";
          const tone = Draw.tone({
            error: s.stuck && writes,
            active: s.active === p.pid && s.fd.includes(+fd),
          });
          g += writes
            ? Draw.edge({ k: `w${side}${fd}`, x1, y1, x2, y2, arrow: true, tone })
            : Draw.edge({ k: `w${side}${fd}`, x1: x2, y1: y2, x2: x1, y2: y1, arrow: true, tone });
        }
      }
      g += Draw.cell({
        k: "pw",
        x: PX,
        y: pipeY["write end"],
        w: PW,
        h: 34,
        t: `write end: ${s.writers}`,
        cls: "small",
        tone: s.stuck ? "error" : "",
      });
      g += Draw.cell({
        k: "pb",
        x: PX,
        y: pipeY.buffer,
        w: PW,
        h: 34,
        t: s.buffer.length > 13 ? s.buffer.slice(0, 11) + "\u2026" : s.buffer || "empty",
        tone: s.buffer ? "active" : "",
      });
      g += Draw.cell({
        k: "pr",
        x: PX,
        y: pipeY["read end"],
        w: PW,
        h: 34,
        t: `read end: ${s.readers}`,
        cls: "small",
      });
      g +=
        Draw.wire({
          k: "f1",
          arrow: true,
          pts: [
            [W / 2, 96],
            [W / 2, 114],
          ],
        }) +
        Draw.wire({
          k: "f2",
          arrow: true,
          pts: [
            [W / 2, 148],
            [W / 2, 166],
          ],
        });
      g += Draw.text({
        k: "pl",
        x: W / 2,
        y: 214,
        t: "open descriptors per end",
        anchor: "middle",
        cls: "dim",
      });
    }
    g += box(s.parent, left, "P") + box(s.child, right, "C");
    return (
      Draw.panel(
        "",
        Draw.svg(W, 238, `<g style="transform:translate(0px,10px)">${g}</g>`, {
          label: "Descriptor tables and pipe",
        }),
        { k: "pipe", w: W }
      ) +
      Draw.panel(
        "Child has read",
        Draw.chips(s.got ? [{ k: "got", t: s.got, tone: "done" }] : [], "nothing yet"),
        { k: "got" }
      )
    );
  };

  return (s) => (s.program === "forks" ? drawProcessTree(s) : drawPipe(s));
})();
