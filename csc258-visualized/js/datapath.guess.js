/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Datapath.guess = (s, n) => {
  if (n.phase === "alu") {
    const { a, second, alu, imm } = n.v;
    return {
      ask: `${
        n.control.ALUSrc ? `The ALU gets ${a} and the number ${imm}` : `The ALU gets ${a} and ${second}`
      }. What comes out?`,
      options: Live.choices(alu, [a + second, a - second, a, second, alu + 4]),
      right: alu,
    };
  }
  if (n.phase === "write" && n.v.dest)
    return {
      ask: `${n.ins.text} has its result. Which register gets it?`,
      options: Live.choices(n.v.dest, [n.ins.rs, n.ins.rt, "$zero"].filter(Boolean), 3),
      right: n.v.dest,
    };
  if (n.phase === "pc" && n.nextPc !== undefined)
    return {
      ask: "Where does the program counter go now?",
      options: Live.choices(n.nextPc, [n.pc + 4, n.pc, n.pc + 8, n.pc + 12], 3),
      right: n.nextPc,
    };
  return null;
};
Datapath.random = () => {
  const kind = Live.one(["add $t0, $t1, $t2", "sub $t0, $t1, $t2", "lw $t0, 4($t1)"]);
  return { program: kind, regs: `$t1=${4 * Live.int(1, 5)} $t2=${Live.int(1, 9)}` };
};
