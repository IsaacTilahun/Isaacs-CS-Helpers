/* Two threads run count++ on a shared counter, one instruction at a time. */
const RaceCondition = (VISUALIZATIONS.RaceCondition = (() => {
  const BODY = ["load count", "add 1", "store count"];
  const other = { A: "B", B: "A" };
  return {
    colours: { active: "Running now", done: "Already ran", error: "Waiting, or an update that was lost" },
    fields: [
      {
        name: "order",
        label: "Who runs at each step",
        type: "text",
        hint: "Letters A and B, such as AABBBA.",
      },
      {
        name: "lock",
        label: "Lock",
        type: "select",
        options: [
          ["no", "No lock"],
          ["yes", "With a lock"],
        ],
      },
    ],
    presets: [
      { label: "One after the other", raw: { order: "AAABBB", lock: "no" } },
      { label: "A bad moment to switch", raw: { order: "AABBBA", lock: "no" } },
      { label: "Same switch, with a lock", raw: { order: "AABBBA", lock: "yes" } },
    ],
    parseInput(raw) {
      const order = String(raw.order ?? "")
        .toUpperCase()
        .replace(/[\s,]/g, "");
      if (!/^[AB]+$/.test(order)) return { ok: false, error: "Use at least one letter, each A or B." };
      if (order.length > 200) return { ok: false, error: Parse.over(order.length, 200, "letters") };
      return { ok: true, input: { order, lock: raw.lock === "yes", open: raw.open === "yes" } };
    },
    generateSteps({ order, lock, open }) {
      const code = lock ? ["lock", ...BODY, "unlock"] : BODY;
      const th = { A: { pc: 0, reg: null }, B: { pc: 0, reg: null } };
      let count = 0;
      let holder = null;
      let now = null;
      let ran = null;
      let waiting = null;
      const { steps, say } = Track(() => ({ code, th, count, holder, now, ran, waiting, lock }));
      say("Two threads each run count++ once. It is really three instructions. The answer should be 2.");
      const turn = (me) => {
        const t = th[me];
        if (t.pc >= code.length) return;
        const op = code[t.pc];
        now = me;
        ran = t.pc;
        if (op === "lock" && holder) {
          if (waiting === me) return;
          waiting = me;
          return say(`Thread ${me} wants the lock, but thread ${holder} has it. Thread ${me} has to wait.`);
        }
        t.pc++;
        if (op === "lock") {
          holder = me;
          waiting = null;
          say(`Thread ${me} takes the lock.`);
        } else if (op === "unlock") {
          holder = null;
          say(`Thread ${me} releases the lock.`);
        } else if (op === BODY[0]) {
          t.reg = count;
          say(`Thread ${me} copies count into its own register: ${count}.`);
        } else if (op === BODY[1]) {
          t.reg++;
          say(`Thread ${me} adds 1 in its register. Memory still says ${count}.`);
        } else {
          const lost = count >= t.reg;
          count = t.reg;
          say(
            lost
              ? `Thread ${me} stores ${count}, on top of thread ${other[me]}'s ${count}. Thread ${other[me]}'s update is lost.`
              : `Thread ${me} stores ${count}.`,
            { lost }
          );
        }
      };
      // Letters first, then whoever still has work to do. An open run waits for the next letter instead.
      [...order].forEach(turn);
      if (open && (th.A.pc < code.length || th.B.pc < code.length)) return steps;
      for (let guard = 0; guard < 20 && (th.A.pc < code.length || th.B.pc < code.length); guard++)
        turn(
          th.A.pc < code.length && waiting !== "A"
            ? "A"
            : th.B.pc < code.length && !(waiting === "B" && holder)
            ? "B"
            : "A"
        );
      now = null;
      say(
        count === 2
          ? "Both updates counted. The result is 2."
          : "Two threads added 1, and the result is 1. Nothing crashed and nothing warned you.",
        { end: true }
      );
      return steps;
    },
  };
})());
