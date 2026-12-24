/* A Moore machine: state register, next-state logic and one output. */
const Fsm = (VISUALIZATIONS.Fsm = (() => {
  // next[state] = [on 0, on 1]
  const MACHINES = {
    seq: {
      name: "Finds 101",
      next: { A: ["A", "B"], B: ["C", "B"], C: ["A", "D"], D: ["C", "B"] },
      code: { A: "00", B: "01", C: "10", D: "11" },
      out: ["D"],
      means: { A: "nothing useful yet", B: "just saw 1", C: "just saw 10", D: "just saw 101" },
      at: { A: [80, 130], B: [250, 130], C: [420, 130], D: [590, 130] },
    },
    count: {
      name: "Counts ones in threes",
      next: { A: ["A", "B"], B: ["B", "C"], C: ["C", "A"] },
      code: { A: "00", B: "01", C: "10" },
      out: ["A"],
      means: {
        A: "ones so far: 0, 3, 6...",
        B: "one more than a multiple of 3",
        C: "two more than a multiple of 3",
      },
      at: { A: [120, 130], B: [335, 130], C: [550, 130] },
    },
  };
  return {
    colours: { active: "The current state and bit", done: "The next state, or bits already read" },
    MACHINES,
    fields: [
      {
        name: "machine",
        label: "Machine",
        type: "select",
        options: Object.entries(MACHINES).map(([k, m]) => [k, m.name]),
      },
      { name: "input", label: "Input, one bit per clock", type: "text", hint: "Digits, each 0 or 1." },
    ],
    presets: [
      { label: "Find 101", raw: { machine: "seq", input: "1101" } },
      { label: "Overlapping matches", raw: { machine: "seq", input: "10101" } },
      { label: "Count in threes", raw: { machine: "count", input: "110101" } },
    ],
    parseInput(raw) {
      const t = String(raw.input ?? "").replace(/\s/g, "");
      if (!/^[01]+$/.test(t)) return { ok: false, error: "Enter at least one digit, each 0 or 1." };
      return t.length > 200
        ? { ok: false, error: Parse.over(t.length, 200, "digits") }
        : { ok: true, input: { machine: raw.machine, bits: [...t].map(Number) } };
    },
    generateSteps({ machine, bits }) {
      const m = MACHINES[machine];
      let state = "A";
      let next = null;
      let i = -1;
      const outs = [];
      const out = (s) => (m.out.includes(s) ? 1 : 0);
      const { steps, say } = Track(() => ({ machine, bits, state, next, i, outs, out: out(state) }));
      say(`Start in state A, stored in two flip-flops as ${m.code.A}. It means: ${m.means.A}.`);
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
        `The output was 1 after ${hits} of ${bits.length} bits. Two flip-flops were all the memory it needed.`
      );
      return steps;
    },
  };
})());
