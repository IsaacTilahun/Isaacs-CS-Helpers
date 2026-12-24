/* A parent and a child ending in different orders. */
const WaitZombie = (VISUALIZATIONS.WaitZombie = (() => ({
  colours: { active: "Running now", done: "Already ran", error: "Finished, but not collected" },
  fields: [
    {
      name: "order",
      label: "Who runs at each step",
      type: "text",
      hint: "P for the parent, C for the child. The parent goes first.",
    },
    {
      name: "waits",
      label: "Parent calls wait",
      type: "select",
      options: [
        ["yes", "Yes"],
        ["no", "No"],
      ],
    },
  ],
  presets: [
    { label: "Child finishes first", raw: { order: "PCCPPP", waits: "yes" } },
    { label: "Parent waits first", raw: { order: "PPPCCP", waits: "yes" } },
    { label: "Parent never waits", raw: { order: "PCCPP", waits: "no" } },
    { label: "Parent leaves first", raw: { order: "PPPCC", waits: "no" } },
  ],
  parseInput(raw) {
    const order = String(raw.order ?? "")
      .toUpperCase()
      .replace(/[\s,]/g, "");
    if (!/^P[PC]*$/.test(order))
      return { ok: false, error: "Use the letters P and C, starting with P for the fork." };
    if (order.length > 200) return { ok: false, error: Parse.over(order.length, 200, "letters") };
    return { ok: true, input: { order, waits: raw.waits === "yes", open: raw.open === "yes" } };
  },
  generateSteps({ order, waits, open }) {
    const code = {
      P: ["fork()", "work", ...(waits ? ["wait(&status)"] : []), "exit(0)"],
      C: ["work", "exit(3)"],
    };
    const pc = { P: 0, C: 0 };
    const st = { P: "running", C: "not born" };
    let now = null;
    let ran = null;
    let got = null;
    let parentOfC = "100";
    const { steps, say } = Track(() => ({ code, pc, st, now, ran, got, parentOfC }));
    say("The parent is process 100. It will fork a child that ends with exit(3).");
    const reap = () => {
      got = 3;
      st.C = "gone";
    };
    const turn = (me) => {
      const op = code[me][pc[me]];
      if (!op || st[me] === "not born" || st[me] === "gone" || st[me] === "zombie" || st[me] === "blocked")
        return;
      now = me;
      ran = pc[me];
      if (op === "fork()") {
        pc.P++;
        st.C = "running";
        return say("fork makes process 101. There are now two running processes.");
      }
      if (op === "work") {
        pc[me]++;
        return say(`The ${me === "P" ? "parent" : "child"} does some work.`);
      }
      if (op === "wait(&status)") {
        if (st.C === "zombie") {
          pc.P++;
          reap();
          return say("wait picks up the 3 and the zombie is finally removed.");
        }
        st.P = "blocked";
        return say("The child is still running, so the parent goes to sleep inside wait.");
      }
      pc[me]++;
      if (me === "C") {
        if (st.P === "gone") {
          st.C = "gone";
          return say(
            "The child exits. init, which adopted it, calls wait straight away, so nothing is left behind."
          );
        }
        if (st.P === "blocked") {
          st.P = "running";
          pc.P++;
          reap();
          return say("The child exits with 3. The parent wakes up inside wait and gets the 3.");
        }
        st.C = "zombie";
        return say(
          "The child exits, but nobody has asked for its result. It stays in the process table as a zombie, holding the number 3."
        );
      }
      st.P = "gone";
      if (st.C === "zombie") {
        st.C = "gone";
        parentOfC = "1";
        return say("The parent exits without ever calling wait. init adopts the zombie and removes it.");
      }
      if (st.C === "running") {
        parentOfC = "1";
        return say("The parent exits first. The child is an orphan, so init (process 1) adopts it.");
      }
      say("The parent exits.");
    };
    [...order].forEach(turn);
    // An open run stops here and waits for the next choice.
    if (open && (st.P !== "gone" || st.C !== "gone")) return steps;
    for (let i = 0; i < 12 && (st.P !== "gone" || st.C !== "gone"); i++) turn(st.C === "running" ? "C" : "P");
    now = null;
    say(
      got === 3
        ? "Both are gone, and the parent knows how the child ended."
        : "Both are gone, but nobody ever read the child's result."
    );
    return steps;
  },
}))());
