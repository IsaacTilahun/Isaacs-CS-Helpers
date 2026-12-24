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
  /** The Java for these choices, as [name of the line, code]. */
  const listing = ({ thrown, load, main }) => [
    ["main", "void main() {"],
    ...(main === "none"
      ? [["callLoad", "  load();"]]
      : [
          ["callLoad", "  try { load(); }"],
          ["catch main", `  catch (${main} e) { sorry(e); }`],
        ]),
    ["", "}"],
    ["load", "void load() {"],
    ["callParse", "  try { parse(); }"],
    ...(load === "none" ? [] : [["catch load", `  catch (${load} e) { log(e); }`]]),
    ["finally", "  finally { file.close(); }"],
    ["", "}"],
    ["parse", "void parse() {"],
    thrown === "none" ? ["throw", "  read(file);"] : ["throw", `  throw new ${thrown}();`],
    ["", "}"],
  ];
  return {
    codeTitle: "Java",
    pseudocode: (input) => listing(input).map(([, code]) => code),
    colours: {
      active: "Running now",
      done: "Its finally block has run",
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
      const names = listing({ thrown, load, main }).map(([name]) => name);
      const line = (...wanted) => names.findIndex((name) => wanted.includes(name)) + 1 || undefined;
      say("main will call load, and load will call parse. load also has a finally block.");
      const call = (f, t, l) => {
        frames.push(f);
        at = f;
        phase = "call";
        say(t, {}, line(l));
      };
      call("main", "main starts.", "main");
      call(
        "load",
        `main calls load, ${main === "none" ? "with no try around it" : "from inside a try"}.`,
        "callLoad"
      );
      call("parse", "load calls parse, from inside a try.", "callParse");
      const cleanup = () => {
        phase = "finally";
        ran.push("finally");
        say(
          flying
            ? "Before the exception leaves load, its finally block runs. It always does."
            : "Before load returns, its finally block runs. It always does.",
          {},
          line("finally")
        );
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
      say(
        `parse throws ${an(thrown)}. It stops right there, and so does everything after it.`,
        {},
        line("throw")
      );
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
            }, so the catch block runs.`,
            {},
            line(`catch ${f}`)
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
            ? `${f} has no catch block, so it cannot stop the exception.`
            : `${f} catches ${c}, but ${thrown} is not one of those. It cannot stop the exception.`,
          {},
          line(`catch ${f}`, f === "load" ? "callParse" : "callLoad")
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
