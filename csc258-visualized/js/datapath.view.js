/* The datapath, with the control signals, registers and memory below it. */
Datapath.view = (s) => {
  const WIRES = {
    "pc-im": [
      [56, 240],
      [90, 240],
    ],
    "pc-add": [
      [72, 240],
      [72, 85],
      [106, 85],
    ],
    "add-mux": [
      [162, 85],
      [190, 85],
      [190, 52],
      [610, 52],
    ],
    "add-br": [
      [440, 52],
      [440, 102],
      [476, 102],
    ],
    "br-mux": [
      [540, 112],
      [570, 112],
      [570, 90],
      [610, 90],
    ],
    "mux-pc": [
      [632, 71],
      [656, 71],
      [656, 16],
      [6, 16],
      [6, 240],
      [16, 240],
    ],
    "im-rs": [
      [184, 206],
      [270, 206],
    ],
    "im-rt": [
      [184, 232],
      [270, 232],
    ],
    "im-rt2": [
      [206, 232],
      [206, 266],
      [224, 266],
    ],
    "im-rd": [
      [184, 288],
      [224, 288],
    ],
    "dst-regs": [
      [244, 277],
      [270, 277],
    ],
    "im-imm": [
      [137, 300],
      [137, 368],
      [278, 368],
    ],
    "rd1-alu": [
      [374, 214],
      [476, 214],
    ],
    "rd2-mux": [
      [374, 268],
      [420, 268],
    ],
    "rd2-mem": [
      [394, 268],
      [394, 334],
      [562, 334],
      [562, 292],
      [582, 292],
    ],
    "ext-mux": [
      [366, 368],
      [408, 368],
      [408, 302],
      [420, 302],
    ],
    "ext-br": [
      [384, 368],
      [384, 122],
      [476, 122],
    ],
    "mux-alu": [
      [440, 285],
      [456, 285],
      [456, 268],
      [476, 268],
    ],
    "alu-mem": [
      [538, 240],
      [582, 240],
    ],
    "alu-wb": [
      [558, 240],
      [558, 190],
      [690, 190],
      [690, 240],
      [706, 240],
    ],
    "mem-wb": [
      [672, 278],
      [706, 278],
    ],
    "wb-regs": [
      [726, 259],
      [744, 259],
      [744, 408],
      [254, 408],
      [254, 302],
      [270, 302],
    ],
    zero: [
      [506, 194],
      [506, 158],
      [621, 158],
      [621, 104],
    ],
  };
  const v = s.v;
  const on = (w) => s.wires.includes(w);
  const was = (w) => s.past.includes(w);
  let g = "";
  // Idle wires first, so that active ones are never crossed out by them.
  const rank = (w) => (on(w) ? 2 : was(w) ? 1 : 0);
  for (const w of Object.keys(WIRES).sort((a, b) => rank(a) - rank(b)))
    g += Draw.wire({ k: w, pts: WIRES[w], arrow: true, tone: Draw.tone({ active: on(w), done: was(w) }) });

  const box = (k, x, y, w, h, t, cls = "small prose") =>
    Draw.cell({ k: "b" + k, x, y, w, h, t, cls, tone: s.boxes.includes(k) ? "active" : "" });
  g += box("pc", 16, 210, 40, 60, ["PC", s.pc], "small");
  g += box("add4", 108, 64, 54, 42, "+ 4", "small");
  g += box("im", 90, 188, 94, 112, ["Instruction", "memory"]);
  g += box("dstmux", 224, 252, 20, 50, "");
  g += box("regs", 270, 188, 104, 126, "Registers");
  g += box("ext", 278, 348, 88, 40, "Sign extend");
  g += box("alumux", 420, 254, 20, 62, "");
  g += box("alu", 476, 194, 62, 92, ["ALU", v.alu === undefined || String(v.alu).length > 6 ? "" : v.alu]);
  g += box("bradd", 476, 92, 64, 40, ["+ (\u00d7 4)"]);
  g += box("dm", 582, 210, 90, 104, ["Data", "memory"]);
  g += box("wbmux", 706, 226, 20, 66, "");
  g += box("pcmux", 610, 38, 22, 66, "");

  const c = s.control || {};
  const pick = (x, y, sig, mux) =>
    c[sig] === null || c[sig] === undefined
      ? ""
      : Draw.text({
          k: "m" + sig,
          x,
          y,
          t: c[sig],
          anchor: "middle",
          cls: "mono" + (s.boxes.includes(mux) ? " lit" : ""),
        });
  g +=
    pick(234, 277, "RegDst", "dstmux") +
    pick(430, 285, "ALUSrc", "alumux") +
    pick(716, 259, "MemtoReg", "wbmux");
  // Values on the wires in use.
  const tag = (w, x, y, t, anchor = "middle") =>
    t !== undefined && t !== null && (on(w) || was(w))
      ? Draw.text({ k: "t" + w, x, y, t, anchor, cls: "mono halo", tone: on(w) ? "active" : "" })
      : "";
  g +=
    tag("add-mux", 300, 40, v.next) +
    tag("rd1-alu", 424, 202, v.a) +
    tag("rd2-mux", 398, 256, v.b) +
    tag("rd2-mem", 480, 346, v.b);
  g +=
    tag("im-imm", 200, 356, v.imm) +
    tag("alu-mem", 560, 228, v.alu) +
    tag("mem-wb", 689, 266, v.loaded) +
    tag("wb-regs", 500, 396, v.value) +
    tag("br-mux", 588, 124, v.jump);
  g +=
    tag("im-rs", 228, 194, s.ins && s.ins.rs) +
    tag("im-rt", 228, 220, s.ins && s.ins.rt) +
    tag("dst-regs", 256, 326, v.dest, "end");
  g += tag("zero", 560, 146, v.zero === undefined ? null : `zero = ${v.zero ? 1 : 0}`);

  const code = s.program.map((p, i) => ({
    k: "i" + i,
    tone: s.ins && i === s.pc / 4 ? "active" : "",
    cells: [i * 4, p.text],
  }));
  const signals = ["RegDst", "ALUSrc", "MemtoReg", "RegWrite", "MemRead", "MemWrite", "Branch", "ALU"];
  const regs = Datapath.REGS.filter((r) => s.regs[r] || s.wrote === r).map((r) => ({
    k: r,
    tone: s.wrote === r ? "active" : "",
    t: `${r} = ${s.regs[r]}`,
  }));
  const mem = s.mem
    .map((w, i) => ({ k: "m" + i, tone: s.touched === i ? "active" : "", t: `${i * 4}: ${w}`, w }))
    .filter((m) => m.w || m.tone);
  return (
    Draw.panel(s.ins ? s.ins.text : "", Draw.svg(752, 418, g, { label: "Single-cycle datapath" }), {
      w: 752,
      k: "datapath",
    }) +
    Draw.panel("Program", Draw.table({ cols: ["Address", "Instruction"], rows: code }), { k: "program" }) +
    `<div class="side" data-k="side">` +
    Draw.panel(
      "Signals that are on",
      Draw.chips(
        signals.filter((n) => c[n]).map((n) => ({ k: n, t: n === "ALU" ? `ALU ${c[n]}` : n })),
        "none yet"
      ),
      { k: "control" }
    ) +
    Draw.panel("Registers", Draw.chips(regs, "all 0"), { k: "regs" }) +
    Draw.panel("Memory", Draw.chips(mem, "all 0"), { k: "mem" }) +
    `</div>`
  );
};
