/*
 * The datapath, with the control signals, registers and memory below it.
 * It is drawn twice, from the two layouts below: across for wide screens and
 * down for phones. Styles show the one that fits.
 *
 *   boxes   [x, y, width, height]
 *   wires   corners, as "x,y x,y"
 *   values  [wire it belongs to, x, y, anchor]: the numbers written on wires
 *   picks   [x, y, name x, name y, anchor]: where a multiplexer shows its
 *           control signal, and where the name of that signal goes
 *   and     [x, y]: the gate that decides whether to branch
 */
Datapath.LAYOUTS = {
  wide: {
    size: [752, 418],
    boxes: {
      pc: [16, 210, 40, 60],
      add4: [108, 64, 54, 42],
      im: [90, 188, 94, 112],
      dstmux: [224, 252, 20, 50],
      regs: [270, 188, 104, 126],
      ext: [278, 348, 88, 40],
      alumux: [420, 254, 20, 62],
      alu: [476, 194, 62, 92],
      bradd: [476, 92, 64, 40],
      dm: [582, 210, 90, 104],
      wbmux: [706, 226, 20, 66],
      pcmux: [610, 38, 22, 66],
    },
    wires: {
      "pc-im": "56,240 90,240",
      "pc-add": "72,240 72,85 106,85",
      "add-mux": "162,85 190,85 190,52 610,52",
      "add-br": "440,52 440,102 476,102",
      "br-mux": "540,112 570,112 570,90 610,90",
      "mux-pc": "632,71 656,71 656,16 6,16 6,240 16,240",
      "im-rs": "184,206 270,206",
      "im-rt": "184,232 270,232",
      "im-rt2": "206,232 206,266 224,266",
      "im-rd": "184,288 224,288",
      "dst-regs": "244,277 270,277",
      "im-imm": "137,300 137,368 278,368",
      "rd1-alu": "374,214 476,214",
      "rd2-mux": "374,268 420,268",
      "rd2-mem": "394,268 394,334 562,334 562,292 582,292",
      "ext-mux": "366,368 408,368 408,302 420,302",
      "ext-br": "384,368 384,122 476,122",
      "mux-alu": "440,285 456,285 456,268 476,268",
      "alu-mem": "538,240 582,240",
      "alu-wb": "558,240 558,190 690,190 690,240 706,240",
      "mem-wb": "672,278 706,278",
      "wb-regs": "726,259 744,259 744,408 254,408 254,302 270,302",
      zero: "506,194 506,158 621,158 621,104",
    },
    values: {
      next: ["add-mux", 300, 40],
      a: ["rd1-alu", 424, 202],
      b: ["rd2-mux", 398, 256],
      stored: ["rd2-mem", 480, 346],
      imm: ["im-imm", 200, 356],
      alu: ["alu-mem", 560, 228],
      loaded: ["mem-wb", 689, 266],
      value: ["wb-regs", 500, 396],
      jump: ["br-mux", 588, 124],
      rs: ["im-rs", 228, 194],
      rt: ["im-rt", 228, 220],
      dest: ["dst-regs", 256, 326, "end"],
      zero: ["zero", 560, 146],
    },
    picks: {
      RegDst: [234, 277, 234, 316, "middle"],
      ALUSrc: [430, 285, 430, 330, "middle"],
      MemtoReg: [716, 259, 716, 306, "middle"],
    },
    and: [621, 136],
  },
  tall: {
    size: [351, 540],
    boxes: {
      pc: [40, 8, 70, 34],
      pcmux: [236, 12, 84, 24],
      add4: [150, 50, 54, 28],
      im: [30, 88, 130, 44],
      bradd: [240, 104, 80, 32],
      dstmux: [96, 170, 64, 20],
      regs: [30, 214, 130, 50],
      ext: [186, 214, 76, 44],
      alumux: [112, 296, 92, 20],
      alu: [40, 340, 150, 44],
      dm: [40, 420, 110, 44],
      wbmux: [70, 494, 120, 20],
    },
    wires: {
      "pc-im": "75,42 75,88",
      "pc-add": "75,64 150,64",
      "add-mux": "204,64 256,64 256,36",
      "add-br": "256,64 256,104",
      "br-mux": "304,104 304,36",
      "mux-pc": "236,24 110,24",
      "im-rs": "46,132 46,214",
      "im-rt": "72,132 72,214",
      "im-rt2": "72,152 112,152 112,170",
      "im-rd": "144,132 144,170",
      "dst-regs": "128,190 128,214",
      "im-imm": "160,110 224,110 224,214",
      "rd1-alu": "56,264 56,340",
      "rd2-mux": "130,264 130,296",
      "rd2-mem": "130,280 24,280 24,442 40,442",
      "ext-mux": "224,258 224,280 186,280 186,296",
      "ext-br": "262,236 282,236 282,136",
      "mux-alu": "158,316 158,340",
      "alu-mem": "80,384 80,420",
      "alu-wb": "170,384 170,494",
      "mem-wb": "95,464 95,494",
      "wb-regs": "130,514 130,532 10,532 10,239 30,239",
      zero: "190,362 332,362 332,24 320,24",
    },
    values: {
      next: ["add-mux", 230, 52],
      a: ["rd1-alu", 62, 306, "start"],
      b: ["rd2-mux", 136, 272, "start"],
      stored: ["rd2-mem", 30, 402, "start"],
      imm: ["im-imm", 218, 172, "end"],
      alu: ["alu-mem", 86, 400, "start"],
      loaded: ["mem-wb", 101, 478, "start"],
      value: ["wb-regs", 40, 520],
      jump: ["br-mux", 298, 70, "end"],
      rs: ["im-rs", 42, 170, "end"],
      rt: ["im-rt", 76, 202, "start"],
      dest: ["dst-regs", 134, 202, "start"],
      zero: ["zero", 262, 350],
    },
    picks: {
      RegDst: [128, 180, 166, 180, "start"],
      ALUSrc: [158, 306, 210, 306, "start"],
      MemtoReg: [130, 504, 196, 504, "start"],
    },
    and: [332, 200],
  },
};

/** The processor in one layout. name keeps the keys of the two drawings apart. */
Datapath.draw = (s, name) => {
  const { size, boxes, wires, values, picks, and } = Datapath.LAYOUTS[name];
  const v = s.v;
  const control = s.control || {};
  const isOn = (w) => s.wires.includes(w);
  const wasOn = (w) => s.past.includes(w);
  const id = (k) => `${name}-${k}`;

  // Idle wires go first, so that active ones are never crossed out by them.
  const rank = (w) => (isOn(w) ? 2 : wasOn(w) ? 1 : 0);
  const lines = Object.keys(wires)
    .sort((a, b) => rank(a) - rank(b))
    .map((w) =>
      Draw.wire({
        k: id(w),
        pts: wires[w],
        arrow: true,
        tone: Draw.tone({ active: isOn(w), done: wasOn(w) }),
      })
    );

  const aluFits = v.alu !== undefined && String(v.alu).length <= 6;
  const words = {
    pc: name === "tall" ? `PC ${s.pc}` : ["PC", s.pc],
    add4: "+ 4",
    im: ["Instruction", "memory"],
    regs: "Registers",
    ext: name === "tall" ? ["Sign", "extend"] : "Sign extend",
    alu: ["ALU", aluFits ? v.alu : ""],
    bradd: "+ (\u00d7 4)",
    dm: ["Data", "memory"],
  };
  const parts = Object.entries(boxes).map(([k, [x, y, w, h]]) =>
    Draw.cell({
      k: id("b" + k),
      x,
      y,
      w,
      h,
      t: words[k] ?? "",
      cls: "small",
      tone: s.boxes.includes(k) ? "active" : "",
    })
  );

  const chosen = Object.entries(picks)
    .filter(([signal]) => (control[signal] ?? null) !== null)
    .map(([signal, [x, y]]) =>
      Draw.text({ k: id(signal), x, y, t: control[signal], anchor: "middle", cls: "mono" })
    );

  const signals = Object.entries(picks).map(([signal, [, , x, y, anchor]]) =>
    Draw.text({ k: id("name" + signal), x, y, t: signal, anchor, cls: "small dim halo" })
  );
  // Branch AND zero: only then does the PC take the jump.
  const branchGate =
    Draw.cell({
      k: id("and"),
      x: and[0] - 17,
      y: and[1] - 10,
      w: 34,
      h: 20,
      t: "AND",
      cls: "small",
      tone: isOn("zero") ? "active" : "",
    }) +
    Draw.text({
      k: id("branch"),
      x: and[0] - (name === "tall" ? 0 : -24),
      y: and[1] + (name === "tall" ? 20 : 0),
      t: `Branch${isOn("zero") ? " = 1" : ""}`,
      anchor: name === "tall" ? "end" : "start",
      cls: "small dim halo",
    });

  const shown = {
    ...v,
    stored: v.b,
    rs: s.ins?.rs,
    rt: s.ins?.rt,
    zero: v.zero === undefined ? null : `zero = ${v.zero ? 1 : 0}`,
  };
  const numbers = Object.entries(values)
    .filter(([k, [w]]) => (shown[k] ?? null) !== null && (isOn(w) || wasOn(w)))
    .map(([k, [w, x, y, anchor = "middle"]]) =>
      Draw.text({
        k: id("v" + k),
        x,
        y,
        t: shown[k],
        anchor,
        cls: "mono halo",
        tone: isOn(w) ? "active" : "",
      })
    );

  const picture = [...lines, ...parts, branchGate, ...signals, ...chosen, ...numbers].join("");
  return Draw.svg(...size, picture, { label: "Single-cycle datapath" });
};

Datapath.view = (s) => {
  const program = s.program.map((p, i) => ({
    k: "i" + i,
    tone: s.ins && i === s.pc / 4 ? "active" : "",
    cells: [i * 4, p.text],
  }));
  const signals = Object.entries(s.control || {})
    .filter(([, value]) => value)
    .map(([name, value]) => ({ k: name, t: name === "ALU" ? `ALU: ${value}` : name }));
  const registers = Datapath.REGS.filter((r) => s.regs[r] || s.wrote === r).map((r) => ({
    k: r,
    tone: s.wrote === r ? "active" : "",
    t: `${r} = ${s.regs[r]}`,
  }));
  const memory = s.mem
    .map((word, i) => ({ k: "m" + i, tone: s.touched === i ? "active" : "", t: `${i * 4}: ${word}`, word }))
    .filter((m) => m.word || m.tone);

  const drawing =
    `<div class="on-wide" data-k="wide">${Datapath.draw(s, "wide")}</div>` +
    `<div class="on-phone" data-k="tall">${Datapath.draw(s, "tall")}</div>`;
  return (
    Draw.panel(s.ins ? s.ins.text : "", drawing, { w: 752, k: "datapath" }) +
    Draw.panel("Program", Draw.table({ cols: ["Address", "Instruction"], rows: program }), { k: "program" }) +
    `<div class="side" data-k="side">` +
    Draw.panel("Signals that are on", Draw.chips(signals, "none yet"), { k: "control" }) +
    Draw.panel("Registers", Draw.chips(registers, "all 0"), { k: "regs" }) +
    Draw.panel("Memory", Draw.chips(memory, "all 0"), { k: "mem", note: "address: value" }) +
    `</div>`
  );
};
