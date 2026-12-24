/* Give a DFA that claims to know a^n b^n a string it cannot handle. */
const PumpingLemma = (VISUALIZATIONS.PumpingLemma = (() => {
  // to[state] = [on a, on b]. x is the dead state.
  const MACHINES = {
    any: {
      label: "Some a's, then some b's",
      start: "0",
      accept: ["2"],
      states: { 0: [80, 80], 1: [220, 80], 2: [360, 80], x: [220, 220] },
      to: { 0: ["1", "x"], 1: ["1", "2"], 2: ["x", "2"], x: ["x", "x"] },
    },
    parity: {
      label: "Checks odd and even",
      start: "0",
      accept: ["0", "3"],
      states: { 0: [80, 80], 1: [260, 80], 2: [80, 230], 3: [260, 230], x: [420, 155] },
      to: { 0: ["1", "2"], 1: ["0", "3"], 2: ["x", "3"], 3: ["x", "2"], x: ["x", "x"] },
      bends: { "0>1": -30, "1>0": -30, "2>3": -30, "3>2": -30, "2>x": 170 },
    },
    count: {
      label: "Counts to 2",
      start: "0",
      accept: ["0", "4"],
      states: { 0: [80, 80], 1: [220, 80], 2: [360, 80], 3: [360, 220], 4: [220, 220], x: [500, 150] },
      to: { 0: ["1", "x"], 1: ["2", "4"], 2: ["x", "3"], 3: ["x", "4"], 4: ["x", "x"], x: ["x", "x"] },
      bends: { "0>x": -150, "4>x": 150 },
    },
  };
  const step = (m, q, c) => m.to[q][c === "a" ? 0 : 1];
  const run = (m, w) => [...w].reduce((qs, c) => [...qs, step(m, qs.at(-1), c)], [m.start]);
  const inLanguage = (w) => {
    const n = w.length / 2;
    return w === "a".repeat(n) + "b".repeat(n);
  };
  return {
    colours: {
      active: "The loop y, or the current state",
      done: "Already read, or a correct answer",
      error: "Accepts a word it should not",
    },
    MACHINES,
    run,
    inLanguage,
    fields: [
      {
        name: "machine",
        label: "Machine",
        type: "select",
        options: Object.entries(MACHINES).map(([k, m]) => [k, m.label]),
      },
      {
        name: "times",
        label: "How often to repeat y",
        type: "select",
        options: [
          ["0", "0 times"],
          ["2", "2 times"],
          ["3", "3 times"],
          ["4", "4 times"],
          ["5", "5 times"],
        ],
      },
    ],
    presets: [
      { label: "Repeat y", raw: { machine: "any", times: "2" } },
      { label: "Remove y", raw: { machine: "any", times: "0" } },
      { label: "A smarter machine", raw: { machine: "parity", times: "2" } },
      { label: "One that counts", raw: { machine: "count", times: "2" } },
    ],
    parseInput: (raw) =>
      MACHINES[raw.machine] && /^[02345]$/.test(raw.times)
        ? { ok: true, input: { machine: raw.machine, times: +raw.times } }
        : { ok: false, error: "Pick a machine and a number." },
    generateSteps({ machine, times }) {
      const m = MACHINES[machine];
      const p = Object.keys(m.states).length;
      const w = "a".repeat(p) + "b".repeat(p);
      const path = run(m, w);
      let read = 0;
      let split = null;
      let text = w;
      let seen = [m.start];
      let verdict = null;
      const { steps, say } = Track(() => ({
        machine,
        text,
        read,
        split,
        at: run(m, text)[read],
        seen,
        verdict,
      }));
      say(
        `This machine should accept the same number of a's as b's. It has ${p} states, so test it with ${p} a's and ${p} b's.`
      );
      let i = 0;
      let j = 0;
      while (true) {
        read = ++j;
        i = path.indexOf(path[j]);
        if (i < j) break;
        seen = path.slice(0, j + 1);
        say(`Read a. The machine is in state ${path[j]}.`);
      }
      say(
        `Read a. State ${path[j]} again! With ${p} states, ${p} letters always cause a repeat, so this happens while still reading a's.`
      );
      split = [i, j];
      say(
        `Call the part between the two visits y. The machine is in state ${path[j]} before y and after y, so it cannot remember that y was there.`
      );
      read = w.length;
      const good = m.accept.includes(path.at(-1));
      verdict = good ? "accepted" : "rejected";
      if (!good) {
        say(
          `Read the rest. The machine ends in state ${path.at(
            -1
          )} and rejects, but this string should be accepted. The machine is already wrong.`,
          { wrong: true }
        );
        say(
          "It ran out of states to count with. More states would only move the problem to a longer string.",
          { wrong: true }
        );
        return steps;
      }
      say(`Read the rest. The machine ends in state ${path.at(-1)} and accepts, as it should.`);
      const y = w.slice(i, j);
      text = w.slice(0, i) + y.repeat(times) + w.slice(j);
      split = [i, i + y.length * times];
      read = 0;
      verdict = null;
      const as = text.lastIndexOf("a") + 1;
      say(
        times
          ? `Now repeat y ${times} times. The string has ${as} a's but only ${p} b's, so it must be rejected.`
          : `Now leave y out. The string has only ${as} a's but ${p} b's, so it must be rejected.`
      );
      read = text.length;
      const end = run(m, text).at(-1);
      verdict = m.accept.includes(end) ? "accepted" : "rejected";
      say(
        `The machine ends in state ${end} again and accepts. It is wrong, and any other DFA fails in the same way.`,
        { wrong: true }
      );
      return steps;
    },
  };
})());
