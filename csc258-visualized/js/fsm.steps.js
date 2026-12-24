/* A Moore machine: state register, next-state logic and one output. */
const Fsm = (VISUALIZATIONS.Fsm = (() => {
  const LETTERS = "ABCDEFGH";
  const states = (n) => [...LETTERS.slice(0, n)];
  /** The state's number in binary, which is what the flip-flops hold. */
  const codes = (n) => {
    const width = Math.max(1, Math.ceil(Math.log2(n)));
    return Object.fromEntries(states(n).map((q, i) => [q, i.toString(2).padStart(width, "0")]));
  };

  /** Finds a pattern of bits. State number i means: the last i bits match the start of the pattern. */
  const finder = (pattern) => {
    const n = pattern.length + 1;
    const longestMatch = (seen) => {
      let i = Math.min(seen.length, pattern.length);
      while (!seen.endsWith(pattern.slice(0, i))) i--;
      return LETTERS[i];
    };
    return {
      name: `Finds ${pattern}`,
      goal: `This machine outputs 1 whenever the last ${pattern.length} bits were ${pattern}.`,
      next: Object.fromEntries(
        states(n).map((q, i) => [q, ["0", "1"].map((bit) => longestMatch(pattern.slice(0, i) + bit))])
      ),
      code: codes(n),
      out: [LETTERS[pattern.length]],
      means: Object.fromEntries(
        states(n).map((q, i) => [q, i ? `just saw ${pattern.slice(0, i)}` : "nothing useful yet"])
      ),
    };
  };

  /** Counts ones, going back to the start after every n of them. */
  const counter = (n) => ({
    name: `Counts ones in groups of ${n}`,
    goal: `This machine outputs 1 whenever the number of ones so far is a multiple of ${n}.`,
    next: Object.fromEntries(states(n).map((q, i) => [q, [q, LETTERS[(i + 1) % n]]])),
    code: codes(n),
    out: ["A"],
    means: Object.fromEntries(
      states(n).map((q, i) => [q, i ? `${i} past a full group` : "every group is full"])
    ),
  });

  const build = ({ machine, pattern, group }) => (machine === "count" ? counter(group) : finder(pattern));

  return {
    colours: {
      active: "The current state and bit",
      done: "The next state, or bits already read",
      ring: "Double circle: the output is 1",
    },
    build,
    fields: [
      {
        name: "machine",
        label: "Machine",
        type: "select",
        options: [
          ["seq", "Find a pattern"],
          ["count", "Count ones in groups"],
        ],
      },
      {
        name: "pattern",
        label: "Pattern",
        type: "text",
        hint: "1 to 6 digits, each 0 or 1.",
        when: ["machine", "seq"],
      },
      { name: "group", label: "Group size", type: "text", when: ["machine", "count"] },
      { name: "input", label: "Input, one bit per clock", type: "text", hint: "Digits, each 0 or 1." },
    ],
    presets: [
      { label: "Find 101", raw: { machine: "seq", pattern: "101", group: "3", input: "1101" } },
      { label: "Overlapping matches", raw: { machine: "seq", pattern: "101", group: "3", input: "10101" } },
      { label: "Count in threes", raw: { machine: "count", pattern: "101", group: "3", input: "110101" } },
      {
        label: "A longer pattern",
        raw: { machine: "seq", pattern: "11011", group: "3", input: "110110111" },
      },
    ],
    parseInput(raw) {
      const t = String(raw.input ?? "").replace(/\s/g, "");
      if (!/^[01]+$/.test(t)) return { ok: false, error: "Enter at least one digit, each 0 or 1." };
      if (t.length > 200) return { ok: false, error: Parse.over(t.length, 200, "digits") };
      const pattern = String(raw.pattern ?? "").replace(/\s/g, "");
      if (raw.machine !== "count" && !/^[01]{1,6}$/.test(pattern))
        return { ok: false, error: "The pattern needs 1 to 6 digits, each 0 or 1. For example, 1101." };
      const group = Parse.whole(raw.group, { name: "The group size", lo: 2, hi: 8 });
      if (raw.machine === "count" && group.error) return { ok: false, error: group.error };
      return {
        ok: true,
        input: { machine: raw.machine, pattern, group: group.value, bits: [...t].map(Number) },
      };
    },
    generateSteps({ machine, pattern = "101", group = 3, bits }) {
      const m = build({ machine, pattern, group });
      let state = "A";
      let next = null;
      let i = -1;
      const outs = [];
      const out = (s) => (m.out.includes(s) ? 1 : 0);
      const { steps, say } = Track(() => ({ machine: m, bits, state, next, i, outs, out: out(state) }));
      const size = m.code.A.length;
      const memory = `${size} flip-flop${size > 1 ? "s" : ""}`;
      say(`${m.goal} Start in state A, stored in ${memory} as ${m.code.A}.`);
      bits.forEach((b, j) => {
        i = j;
        next = m.next[state][b];
        say(
          `The input is ${b}. From ${state}, the arrow marked ${b} leads to ${next}. Nothing is stored yet.`
        );
        state = next;
        next = null;
        outs.push(out(state));
        say(
          `The clock rises and the flip-flops store ${m.code[state]}. State ${state}: ${
            m.means[state]
          }. The output is ${out(state)}.`,
          { edge: true }
        );
      });
      i = bits.length;
      const hits = outs.filter(Boolean).length;
      say(
        `The output was 1 after ${hits} of ${bits.length} bits. It needed only ${memory} of memory, however long the input is.`
      );
      return steps;
    },
  };
})());
