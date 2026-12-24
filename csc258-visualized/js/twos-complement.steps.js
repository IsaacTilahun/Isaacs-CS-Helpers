/* Negating and adding 4-bit numbers. Bits are listed from the left. */
const TwosComplement = (VISUALIZATIONS.TwosComplement = (() => {
  const PLACE = [-8, 4, 2, 1];
  const bitsOf = (n) => [3, 2, 1, 0].map((i) => ((n & 15) >> i) & 1);
  const valueOf = (bits) => bits.reduce((t, b, i) => t + b * PLACE[i], 0);
  const m = (n) => String(n).replace("-", "\u2212");
  const sum = (bits) =>
    bits
      .map((b, i) => (b ? PLACE[i] : null))
      .filter((v) => v !== null)
      .map(m)
      .join(" + ") || "0";
  return {
    colours: { active: "The column being added", done: "Bits that are 1", error: "Overflow: does not fit" },
    PLACE,
    valueOf,
    fields: [
      {
        name: "op",
        label: "What to do",
        type: "select",
        options: [
          ["negate", "Negate a number"],
          ["add", "Add two numbers"],
        ],
      },
      { name: "a", label: "First number", type: "text", numeric: true, hint: "\u22128 to 7." },
      {
        name: "b",
        label: "Second number",
        type: "text",
        numeric: true,
        hint: "\u22128 to 7.",
        when: ["op", "add"],
      },
    ],
    presets: [
      { label: "Negate 6", raw: { op: "negate", a: "6", b: "0" } },
      { label: "5 + \u22123", raw: { op: "add", a: "5", b: "-3" } },
      { label: "5 + 4 is too big", raw: { op: "add", a: "5", b: "4" } },
      { label: "Negate \u22128", raw: { op: "negate", a: "-8", b: "0" } },
    ],
    parseInput(raw) {
      const read = (t, name) => Parse.whole(String(t ?? "").replace("\u2212", "-"), { name, lo: -8, hi: 7 });
      const a = read(raw.a, "The first number");
      const b = raw.op === "add" ? read(raw.b, "The second number") : { value: 0 };
      return a.error || b.error
        ? { ok: false, error: a.error || b.error }
        : { ok: true, input: { op: raw.op, a: a.value, b: b.value } };
    },
    generateSteps({ op, a, b }) {
      const rows = [];
      const carry = [null, null, null, null, null];
      let col = null;
      let bad = false;
      const { steps, say } = Track(() => ({ rows, carry, col, bad, op }));
      const add = (label, bits) => rows.push({ label, bits });
      add(m(a), bitsOf(a));
      say(`${m(a)} in 4 bits. The leftmost bit is worth ${m(-8)}: ${sum(bitsOf(a))} = ${m(a)}.`);
      if (op === "negate") {
        add(
          "flip",
          bitsOf(a).map((x) => 1 - x)
        );
        say(`Flip every bit. That gives ${m(valueOf(rows[1].bits))}, one less than we want.`);
        const r = bitsOf(-a);
        add("add 1", r);
        bad = valueOf(r) !== -a;
        say(
          bad
            ? `Add 1, and we are back at ${m(-8)}. There is no +8 in 4 bits, so ${m(-8)} has no opposite.`
            : `Add 1: ${sum(r)} = ${m(valueOf(r))}. Done.`
        );
        return steps;
      }
      add(m(b), bitsOf(b));
      say(
        `${m(b)} is ${sum(bitsOf(b))}. Now add the columns from the right, exactly as for ordinary binary.`
      );
      const out = [null, null, null, null];
      add("sum", out);
      let c = 0;
      for (let i = 3; i >= 0; i--) {
        const [x, y] = [rows[0].bits[i], rows[1].bits[i]];
        const t = x + y + c;
        out[i] = t % 2;
        carry[i] = t > 1 ? 1 : 0;
        col = i;
        say(
          `${x} + ${y}${c ? " + 1 carried" : ""} = ${t}. Write ${t % 2}${
            t > 1 ? (i ? ", carry 1" : ". The last carry has nowhere to go, so drop it") : ""
          }.`
        );
        c = t > 1 ? 1 : 0;
      }
      col = null;
      const v = valueOf(out);
      bad = v !== a + b;
      say(
        bad
          ? `The answer reads ${m(v)}, but it should be ${m(a + b)}. Two ${
              a < 0 ? "negative" : "positive"
            } numbers gave a ${v < 0 ? "negative" : "positive"} one: overflow.`
          : `${sum(out)} = ${m(v)}, which is right. No special rule for negative numbers was needed.`
      );
      return steps;
    },
  };
})());
