/* A full adder gate by gate, and a 4-bit ripple-carry adder. No DOM. */
const Adder = (VISUALIZATIONS.Adder = (() => {
  const parseInput = (raw) => {
    if (raw.mode === "full") {
      const bits = {};
      for (const [name, label] of [
        ["a", "A"],
        ["b", "B"],
        ["cin", "Carry in"],
      ]) {
        if (raw[name] !== "0" && raw[name] !== "1") return { ok: false, error: `${label} must be 0 or 1.` };
        bits[name] = +raw[name];
      }
      return { ok: true, input: { mode: "full", ...bits } };
    }
    if (raw.mode !== "ripple") return { ok: false, error: "Pick a circuit." };
    const nums = {};
    for (const name of ["x", "y"]) {
      const t = String(raw[name] ?? "").trim();
      if (!/^\d+$/.test(t) || +t > 15)
        return {
          ok: false,
          error: `${name.toUpperCase()} must be a whole number from 0 to 15, since four bits cannot hold more.`,
        };
      nums[name] = +t;
    }
    return { ok: true, input: { mode: "ripple", ...nums } };
  };

  const fullAdder = (a, b, cin) => {
    const p = a ^ b;
    const g = a & b;
    const h = p & cin;
    return { p, g, h, s: p ^ cin, cout: g | h };
  };

  const fullSteps = ({ a, b, cin }) => {
    const v = { a, b, cin, p: null, g: null, h: null, s: null, cout: null };
    const steps = [];
    const push = (codeLine, gate, fresh, caption) =>
      steps.push({ caption, codeLine, state: { mode: "full", v: { ...v }, gate, fresh } });
    const r = fullAdder(a, b, cin);
    push(
      1,
      null,
      ["a", "b", "cin"],
      `The inputs are A = ${a}, B = ${b} and carry in = ${cin}. No gate has settled yet, so every output is a ?.`
    );
    v.p = r.p;
    push(
      2,
      "xor1",
      ["p"],
      `The first XOR asks whether A and B differ. ${
        a === b ? `Both are ${a}, so it outputs 0.` : "They do, so it outputs 1."
      }`
    );
    v.g = r.g;
    push(
      3,
      "and1",
      ["g"],
      `This AND asks whether A and B are both 1. ${
        r.g ? "They are, so there is a carry whatever the carry in is." : "They are not, so it outputs 0."
      }`
    );
    v.s = r.s;
    push(
      4,
      "xor2",
      ["s"],
      `The second XOR adds in the carry: ${r.p} XOR ${cin} = ${r.s}. That is the sum bit.`
    );
    v.h = r.h;
    push(
      5,
      "and2",
      ["h"],
      `This AND catches the other way to get a carry: exactly one of A and B is 1, and a carry comes in. ${
        r.h ? "Both are true here." : "That is not the case here."
      }`
    );
    v.cout = r.cout;
    push(6, "or", ["cout"], `The OR gives a carry out if either AND did. Carry out is ${r.cout}.`);
    push(
      undefined,
      null,
      [],
      `Check: ${a} + ${b} + ${cin} = ${a + b + cin}, which is ${r.cout}${
        r.s
      } in binary. Carry out is the left digit and the sum is the right one.`
    );
    return steps;
  };

  const rippleSteps = ({ x, y }) => {
    const bit = (n, i) => (n >> i) & 1;
    const s = [null, null, null, null];
    const c = [0, null, null, null, null];
    const steps = [];
    const push = (codeLine, at, caption) =>
      steps.push({ caption, codeLine, state: { mode: "ripple", x, y, s: s.slice(), c: c.slice(), at } });
    const bin = (n) => n.toString(2).padStart(4, "0");
    push(
      1,
      null,
      `Add ${x} (${bin(x)}) and ${y} (${bin(
        y
      )}). All the input bits arrive at once, but only the rightmost adder has its carry in.`
    );
    for (let i = 0; i < 4; i++) {
      const [a, b] = [bit(x, i), bit(y, i)];
      const r = fullAdder(a, b, c[i]);
      s[i] = r.s;
      const total = a + b + c[i];
      c[i + 1] = r.cout;
      push(
        3,
        i,
        `Bit ${i}: ${a} + ${b} + carry ${c[i]} = ${total}, so the sum bit is ${r.s} and the carry is ${
          r.cout
        }.${i < 3 ? ` Now bit ${i + 1} can settle.` : ""}`
      );
    }
    const sum = x + y;
    push(
      4,
      null,
      sum > 15
        ? `The answer is ${sum}, or ${sum.toString(
            2
          )} in binary. It needs five bits. In a 4-bit register the last carry is lost, leaving ${sum - 16}.`
        : `The answer is ${bin(sum)}, which is ${sum}. The last carry is 0, so it fits in four bits.`
    );
    return steps;
  };

  const base = { mode: "full", a: "1", b: "0", cin: "1", x: "6", y: "3" };
  const bits = [
    ["0", "0"],
    ["1", "1"],
  ];
  return {
    colours: { active: "Just settled", done: "Settled at 1" },
    codeTitle: "What it computes",
    pseudocode: ({ mode }) =>
      mode === "full"
        ? [
            "inputs A, B, carry in",
            "P = A XOR B",
            "G = A AND B",
            "sum = P XOR carry in",
            "H = P AND carry in",
            "carry out = G OR H",
          ]
        : [
            "carry 0 = 0",
            "for each bit i, from right to left:",
            "  sum i, carry i+1 = full adder(X i, Y i, carry i)",
            "answer = carry 4, then the sum bits",
          ],
    fields: [
      {
        name: "mode",
        label: "Circuit",
        type: "select",
        options: [
          ["full", "One full adder"],
          ["ripple", "4-bit ripple-carry adder"],
        ],
      },
      { name: "a", label: "A", type: "select", options: bits, when: ["mode", "full"] },
      { name: "b", label: "B", type: "select", options: bits, when: ["mode", "full"] },
      { name: "cin", label: "Carry in", type: "select", options: bits, when: ["mode", "full"] },
      { name: "x", label: "X", type: "text", numeric: true, hint: "0 to 15", when: ["mode", "ripple"] },
      { name: "y", label: "Y", type: "text", numeric: true, hint: "0 to 15", when: ["mode", "ripple"] },
    ],
    presets: [
      { label: "Full adder", raw: base },
      { label: "All inputs on", raw: { ...base, b: "1" } },
      { label: "4-bit: 6 + 3", raw: { ...base, mode: "ripple" } },
      { label: "Carry goes all the way", raw: { ...base, mode: "ripple", x: "15", y: "1" } },
    ],
    parseInput,
    generateSteps: (input) => (input.mode === "full" ? fullSteps(input) : rippleSteps(input)),
    fullAdder,
  };
})());
