/* Draws one step of the page table walk. */
PageTable.view = (s) => {
  const { bin, hex } = PageTable;
  const B = 30; // width of one bit
  const ROW = 23;
  const TOP = 134; // first row of both tables
  const PD = { x: 22, w: 146 };
  const PT = { x: 208, w: 146 };
  const a = s.address;
  const p = s.phase;
  const viaTlb = p === "tlb-hit" || (p === "physical" && s.results[s.now] === "hit");

  const walked =
    { dir: 1, "dir-fault": 1, table: 2, "table-fault": 2, load: 2, fill: 3, physical: 3 }[p] || 0;
  const usedDir = !viaTlb && walked >= 1;
  const usedTable = !viaTlb && walked >= 2;

  // One labelled group of bits.
  const field = (k, x, y, value, width, name, tone) => {
    const bits = value === null ? Array(width).fill("") : bin(value, width).split("");
    return (
      bits.map((b, i) => Draw.cell({ k: `${k}${i}`, x: x + i * B, y, w: B, h: 32, t: b, tone })).join("") +
      Draw.text({
        k: k + "name",
        x: x + (width * B) / 2,
        y: y - 12,
        t: value === null ? name : `${name} ${value}`,
        anchor: "middle",
        tone: tone === "active" ? "active" : "",
      })
    );
  };

  const splitTone = (part) => {
    if (!a) return "";
    if (p === "split") return "active";
    if (part === "offset") return p === "physical" ? "active" : "";
    if (p === "tlb-hit" || p === "tlb-miss") return "active";
    if (part === "dir" && (p === "dir" || p === "dir-fault")) return "active";
    if (part === "index" && (p === "table" || p === "table-fault")) return "active";
    return "";
  };

  let g = "";
  const virtualY = 24;
  g += field("vd", 22, virtualY, a ? a.dir : null, 3, "Directory", splitTone("dir"));
  g += field("vi", 126, virtualY, a ? a.index : null, 3, "Table", splitTone("index"));
  g += field("vo", 230, virtualY, a ? a.offset : null, 6, "Offset", splitTone("offset"));

  // Wires sit under the tables, so draw them first.
  const rowY = (i) => TOP + i * ROW + ROW / 2;
  const physY = 364;
  let wires = "";
  if (a && !viaTlb) {
    if (usedDir)
      wires += Draw.wire({
        k: "w-dir",
        tone: p === "dir" ? "active" : p === "dir-fault" ? "error" : "done",
        arrow: true,
        pts: [
          [67, 56],
          [67, 84],
          [8, 84],
          [8, rowY(a.dir)],
          [PD.x, rowY(a.dir)],
        ],
      });
    if (usedTable) {
      wires += Draw.wire({
        k: "w-ptr",
        tone: "done",
        arrow: true,
        pts: [
          [PD.x + PD.w, rowY(a.dir)],
          [181, rowY(a.dir)],
          [181, TOP - 18],
          [PT.x, TOP - 18],
        ],
      });
      wires += Draw.wire({
        k: "w-idx",
        tone: p === "table" ? "active" : p === "table-fault" ? "error" : "done",
        arrow: true,
        pts: [
          [171, 56],
          [171, 88],
          [370, 88],
          [370, rowY(a.index)],
          [PT.x + PT.w, rowY(a.index)],
        ],
      });
    }
    if (p === "physical")
      wires += Draw.wire({
        k: "w-frame",
        tone: "active",
        arrow: true,
        pts: [
          [PT.x, rowY(a.index)],
          [194, rowY(a.index)],
          [194, physY - 22],
        ],
      });
  }
  if (a && p === "physical")
    wires += Draw.wire({
      k: "w-off",
      tone: "active",
      arrow: true,
      pts: [
        [320, 56],
        [320, 72],
        [392, 72],
        [392, physY - 22],
      ],
    });

  const rows = (k, box, entries, title, pick, tone, word) => {
    const off = viaTlb || p === "tlb-miss" || p === "split" || !a;
    let out = Draw.text({
      k: k + "title",
      x: box.x,
      y: TOP - 18,
      t: title,
      cls: off || !entries ? "dim" : "",
    });
    if (k === "pt")
      out = Draw.text({
        k: k + "title",
        x: box.x + 8,
        y: TOP - 18,
        t: title,
        cls: off || !entries ? "dim" : "",
      });
    for (let i = 0; i < 8; i++) {
      const v = entries ? entries[i] : undefined;
      out += Draw.cell({
        k: k + i,
        x: box.x,
        y: TOP + i * ROW,
        w: box.w,
        h: ROW,
        align: "start",
        cls: "small",
        t: `${bin(i, 3)}\u00a0\u00a0${v === undefined ? "" : v === null ? "not valid" : `${word} ${v}`}`,
        tone: i === pick ? tone : !entries || viaTlb ? "mute" : "",
      });
    }
    return out;
  };
  const isNewTable = p === "load" && s.table.filter((v) => v !== null).length === 1;
  const dirTone = Draw.tone({ error: p === "dir-fault", active: p === "dir" || isNewTable, done: usedDir });
  const tabTone = Draw.tone({
    error: p === "table-fault",
    active: p === "table" || p === "load",
    done: usedTable,
  });
  const showTable = usedDir && p !== "dir-fault";
  g += wires;
  g += rows("pd", PD, s.directory, "Page directory", a && usedDir ? a.dir : -1, dirTone, "frame");
  g += rows(
    "pt",
    PT,
    showTable ? s.table : null,
    showTable ? `Page table ${a.dir} (in frame ${s.directory[a.dir]})` : "Page table",
    a && usedTable ? a.index : -1,
    tabTone,
    "frame"
  );

  const done = p === "physical";
  const pt = done ? "active" : "";
  g += field("pf", 80, physY, done ? s.frame : null, 7, "Frame", pt);
  g += field("po", 300, physY, done ? a.offset : null, 6, "Offset", pt);
  g += Draw.text({
    k: "plabel",
    x: 8,
    y: physY + 16,
    t: done ? hex(s.frame * 64 + a.offset) : "",
    cls: "big mono",
    tone: "active",
  });
  if (done && viaTlb)
    g += Draw.text({ k: "from-tlb", x: 8, y: physY - 12, t: "Frame from TLB", tone: "active" });

  const tones = { hit: "done", miss: "", fault: "error" };
  const accesses = s.addresses.map((v, i) => ({
    k: "a" + i,
    t: hex(v) + (s.results[i] ? ` ${s.results[i]}` : ""),
    tone: a && i === s.now && p !== "end" ? "active" : s.results[i] ? tones[s.results[i]] : "",
  }));

  const oldest = s.tlb.length === 4 ? s.tlb.reduce((b, e, i) => (e.last < s.tlb[b].last ? i : b), 0) : -1;
  const tlb = Array.from({ length: 4 }, (_, i) => {
    const e = s.tlb[i];
    const hot = i === s.slot && (p === "tlb-hit" || p === "fill");
    return {
      k: "tlb" + i,
      tone: Draw.tone({ active: hot, done: i === s.slot && p === "physical" }),
      cells: e
        ? [bin(e.vpn, 6), e.frame, `access ${e.last}${i === oldest ? ", next out" : ""}`]
        : ["\u00a0", "", "empty"],
    };
  });

  return (
    Draw.panel("Accesses", Draw.chips(accesses), { w: 2000 }) +
    Draw.panel(
      a && p !== "end" ? `Virtual address ${hex(a.value)}` : "Virtual address",
      Draw.svg(490, 402, g, { label: "Page table walk" }),
      { k: "walk", w: 490 }
    ) +
    `<div class="side" data-k="side">` +
    Draw.panel("TLB", Draw.table({ cols: ["Page", "Frame", "Last used"], rows: tlb }), {
      note: p === "tlb-miss" ? "no match" : "",
      k: "tlb",
    }) +
    `</div>`
  );
};
