/* A signal arriving between two lines of a running program. */
const Signals = (VISUALIZATIONS.Signals = (() => {
  const PROGRAMS = {
    handler: ["sigaction(SIGINT, handler)", "work 1", "work 2", "work 3", "exit"],
    none: ["work 1", "work 2", "work 3", "exit"],
    block: [
      "sigaction(SIGINT, handler)",
      "block SIGINT",
      "work 1",
      "work 2",
      "unblock SIGINT",
      "work 3",
      "exit",
    ],
  };
  return {
    colours: { active: "Running now", done: "Already ran", error: "Killed, or a signal arriving" },
    PROGRAMS,
    fields: [
      {
        name: "setup",
        label: "The program",
        type: "select",
        options: [
          ["handler", "Has a handler"],
          ["none", "Has no handler"],
          ["block", "Blocks SIGINT for a while"],
        ],
      },
      {
        name: "signal",
        label: "Signal",
        type: "select",
        options: [
          ["SIGINT", "SIGINT (Ctrl-C)"],
          ["SIGKILL", "SIGKILL"],
        ],
      },
      {
        name: "after",
        label: "It arrives after these lines",
        type: "text",
        hint: "Line numbers, such as 2, or 3 4 for two signals.",
      },
    ],
    presets: [
      { label: "Handled", raw: { setup: "handler", signal: "SIGINT", after: "2" } },
      { label: "No handler", raw: { setup: "none", signal: "SIGINT", after: "2" } },
      { label: "Blocked, sent twice", raw: { setup: "block", signal: "SIGINT", after: "3 4" } },
      { label: "SIGKILL", raw: { setup: "block", signal: "SIGKILL", after: "3" } },
    ],
    parseInput(raw) {
      const code = PROGRAMS[raw.setup];
      const hi = code.length - 1;
      const a = Parse.numbers(raw.after, { name: "line numbers", min: 1, max: 50, lo: 1, hi });
      return a.error
        ? { ok: false, error: a.error }
        : { ok: true, input: { setup: raw.setup, signal: raw.signal, after: a.value } };
    },
    generateSteps({ setup, signal, after }) {
      const code = PROGRAMS[setup];
      let pc = -1;
      let pending = false;
      let blocked = false;
      let handled = false;
      let runs = 0;
      let inHandler = false;
      let dead = null;
      let arrow = false;
      const { steps, say } = Track(() => ({
        code,
        pc,
        pending,
        blocked,
        runs,
        inHandler,
        dead,
        arrow,
        signal,
      }));
      say(`The program runs line by line. At some point someone sends it ${signal}.`);
      const deliver = () => {
        pending = false;
        if (!handled) {
          dead = signal;
          return say(
            `Nothing was set up for ${signal}, so the default happens: the program is killed. The lines below never run.`
          );
        }
        inHandler = true;
        runs++;
        say("The program is paused where it is, and the handler runs.");
        inHandler = false;
        say(`The handler returns. The program carries on after line ${pc + 1}, as if nothing happened.`);
      };
      for (let i = 0; i < code.length && !dead; i++) {
        pc = i;
        const op = code[i];
        if (op.startsWith("sigaction")) {
          handled = true;
          say("Tell the kernel: when SIGINT comes, call handler.");
        } else if (op.startsWith("block")) {
          blocked = true;
          say("Ask the kernel to hold back SIGINT for now.");
        } else if (op.startsWith("unblock")) {
          blocked = false;
          say(
            pending
              ? "Stop holding back SIGINT. One was waiting."
              : "Stop holding back SIGINT. None was waiting."
          );
          if (pending) deliver();
        } else
          say(
            op === "exit"
              ? `The program ends normally. The handler ran ${runs === 1 ? "once" : `${runs} times`}.`
              : `Run ${op}.`
          );
        for (const _ of after.filter((a) => a === i + 1)) {
          if (dead) break;
          arrow = true;
          if (signal === "SIGKILL") {
            dead = signal;
            say("SIGKILL arrives. It cannot be blocked or handled, so the program is gone at once.");
          } else if (blocked) {
            const twice = pending;
            pending = true;
            say(
              twice
                ? "SIGINT arrives again. One is already pending, and the kernel only remembers yes or no, so this one is lost."
                : "SIGINT arrives but it is blocked, so the kernel marks it as pending."
            );
          } else {
            say("SIGINT arrives.");
            arrow = false;
            deliver();
          }
          arrow = false;
        }
      }
      return steps;
    },
  };
})());
