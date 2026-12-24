/* An exception travelling up main -> load -> parse. */
const Exceptions = (VISUALIZATIONS.Exceptions = (() => {
  const PARENT = {
    FileNotFoundException: "IOException",
    IOException: "Exception",
    IllegalArgumentException: "RuntimeException",
    RuntimeException: "Exception",
    Exception: null,
  };
  const isA = (t, c) => t !== null && (t === c || isA(PARENT[t], c));
  const an = (name) => `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name}`;
  const catches = ["none", "IOException", "RuntimeException", "Exception"].map((c) => [
    c,
    c === "none" ? "Nothing" : c,
  ]);
  return {
    colours: {
      active: "Running now",
      done: "Caught, or finished normally",
      error: "The exception is passing through",
    },
    isA,
    fields: [
      {
        name: "thrown",
        label: "parse throws",
        type: "select",
        options: [
          ["FileNotFoundException", "FileNotFoundException"],
          ["IllegalArgumentException", "IllegalArgumentException"],
          ["none", "Nothing"],
        ],
      },
      { name: "load", label: "load catches", type: "select", options: catches },
      { name: "main", label: "main catches", type: "select", options: catches },
    ],
    presets: [
      { label: "Caught in main", raw: { thrown: "FileNotFoundException", load: "none", main: "Exception" } },
      {
        label: "Caught in load",
        raw: { thrown: "FileNotFoundException", load: "IOException", main: "Exception" },
      },
      {
        label: "Wrong type",
        raw: { thrown: "IllegalArgumentException", load: "IOException", main: "RuntimeException" },
      },
      {
        label: "Nobody catches it",
        raw: { thrown: "IllegalArgumentException", load: "IOException", main: "none" },
      },
      { label: "No exception", raw: { thrown: "none", load: "IOException", main: "Exception" } },
    ],
    parseInput: (raw) =>
      raw.thrown && raw.load && raw.main
        ? { ok: true, input: raw }
        : { ok: false, error: "Pick one option in each list." },
    generateSteps({ thrown, load, main }) {
      const rule = { load, main };
      const frames = [];
      const ran = [];
      let flying = null;
      let at = null;
      let phase = "call";
      let crashed = false;
      let handled = null;
      const { steps, say } = Track(() => ({ rule, frames, ran, flying, at, phase, crashed, handled }));
      say("main will call load, and load will call parse. load also has a finally block.");
      const call = (f, t) => {
        frames.push(f);
        at = f;
        phase = "call";
        say(t);
      };
      call("main", "main starts.");
      call("load", "main calls load, from inside a try.");
      call("parse", "load calls parse, from inside a try.");
      const cleanup = () => {
        phase = "finally";
        ran.push("finally");
        say("Leaving load, so its finally block runs. It always does.");
      };
      if (thrown === "none") {
        frames.pop();
        at = "load";
        phase = "return";
        say("parse returns normally. The catch blocks are skipped.");
        cleanup();
        frames.pop();
        at = "main";
        phase = "return";
        say("load returns to main as usual. Only the finally block ran.");
        return steps;
      }
      flying = thrown;
      phase = "throw";
      say(`parse throws ${an(thrown)}. It stops right there, and so does everything after it.`);
      frames.pop();
      for (const f of ["load", "main"]) {
        at = f;
        const c = rule[f];
        const ok = c !== "none" && isA(thrown, c);
        phase = ok ? "caught" : "miss";
        if (ok) {
          handled = f;
          say(
            `${f} catches ${c}. ${
              thrown === c ? "That is an exact match" : `${thrown} is a kind of ${c}`
            }, so the catch block runs.`
          );
          flying = null;
          if (f === "load") {
            cleanup();
            frames.pop();
            at = "main";
            phase = "return";
            say("load returns to main normally. main never learns that anything went wrong.");
          } else {
            phase = "return";
            say("main carries on after its catch block. The program did not crash.");
          }
          return steps;
        }
        say(
          c === "none"
            ? `${f} has no catch block, so the exception keeps going up.`
            : `${f} catches ${c}, but ${thrown} is not one of those. The exception keeps going up.`
        );
        if (f === "load") cleanup();
        frames.pop();
      }
      at = null;
      crashed = true;
      phase = "end";
      say(`Nobody caught it. The program stops and prints a stack trace for ${thrown}.`);
      return steps;
    },
  };
})());
