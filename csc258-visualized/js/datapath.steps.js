/* A single-cycle MIPS datapath running add, lw, sw and beq. No DOM. */
const Datapath = (VISUALIZATIONS.Datapath = (() => {
  const REGS = [
    "$zero",
    "$t0",
    "$t1",
    "$t2",
    "$t3",
    "$t4",
    "$t5",
    "$t6",
    "$t7",
    "$s0",
    "$s1",
    "$s2",
    "$s3",
    "$s4",
    "$s5",
    "$s6",
    "$s7",
  ];
  const WORDS = 64;
  const MEMORY = Array.from({ length: WORDS }, (_, i) => [5, 12, 7, 0, 20, 3, 0, 9][i] ?? 0);
  const MAX_RUN = 100;

  /* Control signals per instruction. null means it does not matter. */
  const CONTROL = {
    add: { RegDst: 1, ALUSrc: 0, MemtoReg: 0, RegWrite: 1, MemRead: 0, MemWrite: 0, Branch: 0, ALU: "add" },
    lw: { RegDst: 0, ALUSrc: 1, MemtoReg: 1, RegWrite: 1, MemRead: 1, MemWrite: 0, Branch: 0, ALU: "add" },
    sw: {
      RegDst: null,
      ALUSrc: 1,
      MemtoReg: null,
      RegWrite: 0,
      MemRead: 0,
      MemWrite: 1,
      Branch: 0,
      ALU: "add",
    },
    beq: {
      RegDst: null,
      ALUSrc: 0,
      MemtoReg: null,
      RegWrite: 0,
      MemRead: 0,
      MemWrite: 0,
      Branch: 1,
      ALU: "subtract",
    },
  };

  const parseInput = (raw) => {
    const lines = String(raw.program ?? "")
      .split("\n")
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    if (!lines.length)
      return { ok: false, error: "Enter at least one instruction, for example: add $t0, $t1, $t2" };
    if (lines.length > 100) return { ok: false, error: Parse.over(lines.length, 100, "instructions") };
    const program = [];
    for (const l of lines) {
      const bad = (why) => ({ ok: false, error: `"${l.slice(0, 40)}": ${why}` });
      const op = l.split(/\s+/)[0];
      if (!CONTROL[op]) return bad("only add, lw, sw and beq are available.");
      const r = "(\\$\\w+)";
      const c = "\\s*,\\s*";
      const m = l.match(
        {
          add: RegExp(`^add\\s+${r}${c}${r}${c}${r}$`),
          lw: RegExp(`^lw\\s+${r}${c}(-?\\d+)\\(${r}\\)$`),
          sw: RegExp(`^sw\\s+${r}${c}(-?\\d+)\\(${r}\\)$`),
          beq: RegExp(`^beq\\s+${r}${c}${r}${c}(-?\\d+)$`),
        }[op]
      );
      if (!m)
        return bad(
          {
            add: "write it like add $t0, $t1, $t2.",
            lw: "write it like lw $t0, 4($t1).",
            sw: "write it like sw $t0, 4($t1).",
            beq: "write it like beq $t0, $t1, 2.",
          }[op]
        );
      const unknown = m.slice(1).find((x) => x.startsWith("$") && !REGS.includes(x));
      if (unknown) return bad(`there is no register ${unknown}. Use $zero, $t0 to $t7 or $s0 to $s7.`);
      const ins =
        op === "add"
          ? { op, rd: m[1], rs: m[2], rt: m[3], imm: null }
          : op === "beq"
          ? { op, rs: m[1], rt: m[2], imm: +m[3], rd: null }
          : { op, rt: m[1], imm: +m[2], rs: m[3], rd: null };
      if (ins.imm !== null && Math.abs(ins.imm) > 999) return bad("keep the constant between -999 and 999.");
      program.push({ ...ins, text: l.replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ") });
    }
    const regs = Object.fromEntries(REGS.map((r) => [r, 0]));
    for (const p of String(raw.regs ?? "")
      .toLowerCase()
      .split(/[\s,]+/)
      .filter(Boolean)) {
      const m = p.match(/^(\$?\w+)=(-?\d+)$/);
      const name = m && (m[1].startsWith("$") ? m[1] : "$" + m[1]);
      if (!m || !REGS.includes(name))
        return { ok: false, error: `"${p}" should set one of $t0 to $t7 or $s0 to $s7, like $t1=8.` };
      if (name === "$zero" && +m[2]) return { ok: false, error: "$zero is always 0 and cannot be changed." };
      if (Math.abs(+m[2]) > 999) return { ok: false, error: `${m[2]} is too big. Use -999 to 999.` };
      regs[name] = +m[2];
    }
    const input = { program, regs };
    try {
      generateSteps(input);
    } catch (e) {
      return { ok: false, error: e.message };
    }
    return { ok: true, input };
  };

  /* Wires used by each instruction, grouped by when their value is ready. */
  const generateSteps = ({ program, regs: start }) => {
    const regs = { ...start };
    const mem = MEMORY.slice();
    const steps = [];
    let pc = 0;
    let ran = 0;
    let ins = null;
    let v = {};
    let lit = [];
    const push = (phase, codeLine, caption, wires, boxes, more = {}) => {
      steps.push({
        caption,
        codeLine,
        state: {
          program,
          pc,
          regs: { ...regs },
          mem: mem.slice(),
          ins,
          phase,
          v: { ...v },
          wires,
          boxes,
          past: lit.slice(),
          control: ins && phase !== "fetch" ? CONTROL[ins.op] : null,
          wrote: null,
          touched: null,
          ran,
          ...more,
        },
      });
      lit.push(...wires);
    };

    push(
      "start",
      undefined,
      `The program has ${program.length} instruction${
        program.length === 1 ? "" : "s"
      }. The program counter holds 0, the address of the first one.`,
      [],
      []
    );
    while (pc / 4 < program.length && pc >= 0 && ran < MAX_RUN) {
      ins = program[pc / 4];
      lit = [];
      const { op, rs, rt, rd, imm } = ins;
      const c = CONTROL[op];
      const a = regs[rs];
      const b = regs[rt];
      v = { pc, next: pc + 4 };
      push(
        "fetch",
        1,
        `Fetch. The PC holds ${pc}, so instruction memory returns "${
          ins.text
        }". An adder works out PC + 4 = ${pc + 4} at the same time.`,
        ["pc-im", "pc-add", "add-mux"],
        ["pc", "im", "add4"]
      );

      v = { ...v, a, b, imm };
      const reads =
        op === "lw" ? ["im-rs", "im-imm"] : op === "add" ? ["im-rs", "im-rt"] : ["im-rs", "im-rt", "im-imm"];
      push(
        "decode",
        2,
        {
          add: `Read the registers: ${rs} is ${a} and ${rt} is ${b}.`,
          lw: `Read the base register: ${rs} is ${a}. The constant ${imm} is sign-extended to 32 bits.`,
          sw: `Read ${rs}, the base address (${a}), and ${rt}, the value to store (${b}). Sign-extend the constant ${imm}.`,
          beq: `Read the two registers to compare: ${rs} is ${a} and ${rt} is ${b}. Sign-extend the offset ${imm}.`,
        }[op],
        reads,
        ["regs", ...(op === "add" ? [] : ["ext"])]
      );

      const second = c.ALUSrc ? imm : b;
      const alu = (op === "beq" ? a - second : a + second) | 0; // registers hold 32 bits
      v = { ...v, second, alu, zero: alu === 0 };
      push(
        "alu",
        3,
        op === "add"
          ? `ALUSrc is 0, so the ALU gets both registers and adds them: ${a} + ${b} = ${alu}.`
          : op === "beq"
          ? `The ALU subtracts to compare: ${a} \u2212 ${b} = ${alu}. The zero output is ${
              alu === 0 ? 1 : 0
            }, so the registers are ${alu === 0 ? "" : "not "}equal.`
          : `ALUSrc is 1, so the second input is the constant. The ALU adds it to the base address: ${a} + ${imm} = ${alu}.`,
        ["rd1-alu", ...(c.ALUSrc ? ["ext-mux"] : ["rd2-mux"]), "mux-alu"],
        ["alumux", "alu"]
      );

      let target = pc + 4;
      if (op === "lw" || op === "sw") {
        if (alu % 4 || alu < 0 || alu >= WORDS * 4)
          throw new Error(
            `"${ins.text}" would use address ${alu}. Memory here has addresses 0 to ${
              WORDS * 4 - 4
            }, in multiples of 4.`
          );
        const w = alu / 4;
        if (op === "lw") {
          v = { ...v, loaded: mem[w] };
          push(
            "mem",
            4,
            `MemRead is 1, so data memory returns the word at address ${alu}, which is ${mem[w]}.`,
            ["alu-mem"],
            ["dm"],
            { touched: w }
          );
        } else {
          mem[w] = b;
          push(
            "mem",
            4,
            `MemWrite is 1, so ${b} is written to memory at address ${alu}. No register changes.`,
            ["alu-mem", "rd2-mem"],
            ["dm"],
            { touched: w }
          );
        }
      }
      if (c.RegWrite) {
        const dest = op === "add" ? rd : rt;
        const value = op === "lw" ? v.loaded : alu;
        if (dest !== "$zero") regs[dest] = value;
        v = { ...v, value, dest };
        push(
          "write",
          5,
          `Write back. MemtoReg is ${c.MemtoReg}, so the value comes from ${
            c.MemtoReg ? "memory" : "the ALU"
          }. RegDst is ${c.RegDst}, so it goes to ${dest}${
            dest === "$zero" ? ", which ignores writes and stays 0" : `, now ${value}`
          }.`,
          [op === "lw" ? "mem-wb" : "alu-wb", "wb-regs", op === "add" ? "im-rd" : "im-rt2", "dst-regs"],
          ["wbmux", "dstmux", "regs"],
          { wrote: dest }
        );
      }
      if (op === "beq") {
        const jump = pc + 4 + imm * 4;
        const taken = alu === 0;
        target = taken ? jump : pc + 4;
        if (taken && (jump < 0 || jump > program.length * 4))
          throw new Error(`"${ins.text}" would branch to address ${jump}, outside this program.`);
        v = { ...v, jump };
        push(
          "pc",
          6,
          `The branch adder gives ${pc + 4} + ${imm} \u00d7 4 = ${jump}. Branch is 1 and zero is ${
            taken ? 1 : 0
          }, so the PC becomes ${taken ? `${jump}: the branch is taken` : `${pc + 4}: carry on as usual`}.`,
          ["zero", "ext-br", "add-br", taken ? "br-mux" : "add-mux", "mux-pc"],
          ["bradd", "pcmux", "pc"],
          { nextPc: target }
        );
      } else
        push(
          "pc",
          6,
          `Not a branch, so the PC moves on to ${pc + 4}. All of this happened within one clock cycle.`,
          ["add-mux", "mux-pc"],
          ["pcmux", "pc"],
          { nextPc: target }
        );
      pc = target;
      ran++;
    }
    lit = [];
    ins = null;
    push(
      "end",
      undefined,
      pc / 4 < program.length
        ? `Stopped after ${MAX_RUN} instructions, since this program loops.`
        : `The PC is ${pc}, past the last instruction, so the program is over. It ran ${ran} instruction${
            ran === 1 ? "" : "s"
          } in ${ran} cycle${ran === 1 ? "" : "s"}.`,
      [],
      []
    );
    return steps;
  };

  return {
    colours: { active: "Carrying a value now", done: "Used earlier in this instruction" },
    codeTitle: "One clock cycle",
    pseudocode: [
      "fetch the instruction at PC",
      "read registers, extend the constant",
      "ALU: add, or subtract to compare",
      "read or write data memory",
      "write the result to a register",
      "choose the next PC",
    ],
    fields: [
      {
        name: "program",
        label: "Program",
        type: "lines",
        rows: 6,
        hint: "add $t0, $t1, $t2 / lw $t0, 4($t1) / sw $t0, 4($t1) / beq $t0, $t1, 2.",
      },
      {
        name: "regs",
        label: "Starting registers",
        type: "text",
        hint: "Like $t1=8 $t2=3. The rest start at 0.",
      },
    ],
    presets: [
      { label: "add", raw: { program: "add $t0, $t1, $t2", regs: "$t1=8 $t2=3" } },
      { label: "lw", raw: { program: "lw $t0, 4($t1)", regs: "$t1=12" } },
      { label: "sw", raw: { program: "sw $t2, 8($t1)", regs: "$t1=4 $t2=42" } },
      {
        label: "beq, taken",
        raw: { program: "beq $t1, $t2, 1\nadd $t0, $t1, $t1\nadd $t3, $t1, $t2", regs: "$t1=6 $t2=6" },
      },
      {
        label: "Add two words of memory",
        raw: {
          program: "lw $t0, 0($zero)\nlw $t1, 4($zero)\nadd $t2, $t0, $t1\nsw $t2, 12($zero)",
          regs: "",
        },
      },
    ],
    parseInput,
    generateSteps,
    CONTROL,
    REGS,
    MEMORY,
    MAX_RUN,
  };
})());
