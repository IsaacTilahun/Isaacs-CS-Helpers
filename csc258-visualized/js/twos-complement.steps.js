/* Writing, negating, adding and subtracting signed numbers. Bits are listed from the left. */
const TwosComplement = (VISUALIZATIONS.TwosComplement = (() => {
  /** What each bit is worth: -8, 4, 2, 1 for 4 bits. */
  const placesOf = (width) => Array.from({ length: width }, (_, i) => (i ? 1 : -1) * 2 ** (width - 1 - i));
  const bitsOf = (n, width) => Array.from({ length: width }, (_, i) => (n >> (width - 1 - i)) & 1);
  const valueOf = (bits) => placesOf(bits.length).reduce((total, place, i) => total + bits[i] * place, 0);

  const minus = (n) => String(n).replace("-", "\u2212");
  const inBrackets = (n) => (n < 0 ? `(${minus(n)})` : String(n));
  /** The places that count, written as a sum: "4 + 1". */
  const asSum = (bits) =>
    placesOf(bits.length)
      .filter((_, i) => bits[i])
      .map(minus)
      .join(" + ") || "0";

  /** Reads "-6", "-(6)", "5 + 4" or "5 - 3". */
  const read = (text) => {
    const t = String(text ?? "")
      .replace(/[\u2212\u2013]/g, "-")
      .replace(/\s+/g, "");
    const NUMBER = "\\(?(-?\\d{1,6})\\)?";
    const one = t.match(/^(-?\d{1,6})$/);
    if (one) return { op: "write", a: +one[1], b: 0 };
    const negated = t.match(/^-\((-?\d{1,6})\)$/);
    if (negated) return { op: "negate", a: +negated[1], b: 0 };
    const two = t.match(RegExp(`^${NUMBER}([+-])${NUMBER}$`));
    if (two) return { op: two[2] === "+" ? "add" : "subtract", a: +two[1], b: +two[3] };
    return null;
  };
  /** The opposite of read. */
  const write = ({ op, a, b }) =>
    ({
      write: `${a}`,
      negate: `-(${a})`,
      add: `${a} + ${b < 0 ? `(${b})` : b}`,
      subtract: `${a} - ${b < 0 ? `(${b})` : b}`,
    }[op]);

  const parseInput = (raw) => {
    const width = raw.bits === "8" ? 8 : 4;
    const problem = read(raw.problem);
    if (!problem)
      return { ok: false, error: "Type a number like -6, or a sum with two numbers like 5 + 4 or 5 - 3." };
    const low = -(2 ** (width - 1));
    const high = -low - 1;
    const outside = [problem.a, problem.b].find((n) => n < low || n > high);
    if (outside !== undefined)
      return {
        ok: false,
        error: `${minus(outside)} does not fit in ${width} bits, which go from ${minus(low)} to ${high}.${
          width === 4 ? " Try 8 bits." : ""
        }`,
      };
    return { ok: true, input: { ...problem, width } };
  };

  const generateSteps = ({ op, a, b, width }) => {
    const low = -(2 ** (width - 1));
    const high = -low - 1;
    const rows = []; // { label, bits, from }: from says which number of the problem it is
    const carry = Array(width).fill(0); // carry[i] is carried out of column i
    let adding = []; // the two rows being added
    let column = null;
    let bad = false;
    const { steps, say } = Track(() => ({ rows, carry, adding, column, bad, width }));

    const show = (n, from) => {
      rows.push({ label: minus(n), bits: bitsOf(n, width), from });
      const bits = rows.at(-1).bits;
      say(
        n < 0
          ? `${minus(n)} is ${bits.join("")}. The leftmost bit counts as ${minus(low)}: ${asSum(
              bits
            )} = ${minus(n)}.`
          : `${n} is ${bits.join("")}. Add up the places that have a 1: ${asSum(bits)} = ${n}.`
      );
    };
    /** Adds two rows that turn row number r into its opposite. */
    const negate = (n) => {
      const flipped = rows.at(-1).bits.map((bit) => 1 - bit);
      rows.push({ label: "flip", bits: flipped });
      say(
        `Now make it ${minus(-n)}. First flip every bit: 0 becomes 1, and 1 becomes 0. That gives ${minus(
          valueOf(flipped)
        )}, always one too low.`
      );
      const bits = bitsOf(-n, width);
      const fits = valueOf(bits) === -n;
      rows.push({ label: fits ? minus(-n) : "add 1", bits });
      if (op !== "subtract") bad = !fits;
      say(
        fits
          ? `So add 1: ${asSum(bits)} = ${minus(-n)}.`
          : `Then add 1, and we are back at ${minus(low)}. ${width} bits have no +${-low}, so ${minus(
              low
            )} has no opposite.`
      );
    };

    if (op === "write") {
      if (a >= 0) {
        let left = a;
        const bits = Array(width).fill(null);
        rows.push({ label: String(a), bits, from: "a" });
        say(`Write ${a} with ${width} bits. Go through the places from the left and ask: does it fit?`);
        placesOf(width).forEach((place, i) => {
          column = i;
          const fits = place > 0 && place <= left;
          bits[i] = fits ? 1 : 0;
          if (fits) left -= place;
          say(
            i === 0
              ? `The leftmost place is worth ${minus(place)}. ${a} is not negative, so write 0.`
              : fits
              ? `${place} fits, so write 1. That leaves ${left}.`
              : `${place} is more than the ${left} we have left, so write 0.`
          );
        });
        column = null;
        say(`Done. ${a} is ${bits.join("")}, because ${asSum(bits)} = ${a}.`);
      } else if (a === low) show(a, "a");
      else {
        rows.push({ label: String(-a), bits: bitsOf(-a, width) });
        say(`To write ${minus(a)}, start with plain ${-a}, which is ${rows[0].bits.join("")}.`);
        negate(-a);
      }
      return steps;
    }

    show(a, "a");
    if (op === "negate") {
      negate(a);
      return steps;
    }

    show(b, "b");
    if (op === "subtract") {
      negate(b);
      say(
        b === low
          ? "Add it anyway and see what comes out."
          : `Taking away ${inBrackets(
              b
            )} is the same as adding its opposite. So a computer only needs to add.`
      );
    }
    adding = [0, rows.length - 1];
    const [top, bottom] = adding.map((r) => rows[r].bits);
    const sum = Array(width).fill(null);
    rows.push({ label: "answer", bits: sum });
    let carried = 0;
    for (let i = width - 1; i >= 0; i--) {
      const total = top[i] + bottom[i] + carried;
      column = i;
      sum[i] = total % 2;
      carry[i] = total > 1 ? 1 : 0;
      const inBinary = ["", "", ", which is 10 in binary", ", which is 11 in binary"][total];
      const then = !carry[i] ? "" : i ? " and carry 1" : ". The carry has nowhere to go, so drop it";
      say(
        `${top[i]} + ${bottom[i]}${carried ? " + the carried 1" : ""} = ${total}${inBinary}. Write ${
          sum[i]
        }${then}.`
      );
      carried = carry[i];
    }
    column = null;
    const right = op === "add" ? a + b : a - b;
    const got = valueOf(sum);
    bad = got !== right;
    rows.at(-1).label = minus(got);
    say(
      bad
        ? `Two ${top[0] ? "negative" : "positive"} numbers gave a ${
            got < 0 ? "negative" : "positive"
          } one: ${minus(got)}, not ${minus(right)}. That is overflow. ${minus(
            right
          )} does not fit in ${width} bits.`
        : `The answer is ${sum.join("")}, which is ${minus(got)}.${
            carry[0]
              ? " Dropping a carry did no harm here. That alone is not overflow."
              : " Negative numbers need no special rule."
          }`
    );
    return steps;
  };

  return {
    colours: {
      active: "The column being worked out",
      done: "Bits that are 1",
      error: "Overflow: does not fit",
    },
    placesOf,
    valueOf,
    read,
    write,
    fields: [
      {
        name: "problem",
        label: "Problem",
        type: "text",
        hint: "A number, or two numbers with + or - between them.",
      },
      {
        name: "bits",
        label: "Bits",
        type: "select",
        options: [
          ["4", "4"],
          ["8", "8"],
        ],
      },
    ],
    presets: [
      { label: "Write \u22126", raw: { problem: "-6", bits: "4" } },
      { label: "Subtract: 5 \u2212 3", raw: { problem: "5 - 3", bits: "4" } },
      { label: "Add: 5 + (\u22127)", raw: { problem: "5 + (-7)", bits: "4" } },
      { label: "Too big: 5 + 4", raw: { problem: "5 + 4", bits: "4" } },
      { label: "Write 77 in 8 bits", raw: { problem: "77", bits: "8" } },
      { label: "8 bits: 60 \u2212 85", raw: { problem: "60 - 85", bits: "8" } },
      { label: "The odd one out: \u2212(\u22128)", raw: { problem: "-(-8)", bits: "4" } },
    ],
    parseInput,
    generateSteps,
  };
})());
