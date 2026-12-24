/* What make does after some files are edited. */
const Makefile = (VISUALIZATIONS.Makefile = (() => {
  const SOURCES = ["main.c", "list.h", "list.c"];
  const rules = (full) => ({
    prog: ["main.o", "list.o"],
    "main.o": full ? ["main.c", "list.h"] : ["main.c"],
    "list.o": ["list.c", "list.h"],
  });
  const text = ({ full }) => {
    const r = rules(full);
    return [
      `prog: ${r.prog.join(" ")}`,
      "\tgcc -o prog main.o list.o",
      `main.o: ${r["main.o"].join(" ")}`,
      "\tgcc -c main.c",
      `list.o: ${r["list.o"].join(" ")}`,
      "\tgcc -c list.c",
    ].map((l) => l.replace("\t", "    "));
  };
  const LINE = { prog: 1, "main.o": 3, "list.o": 5 };
  return {
    colours: { active: "Being built now", done: "Up to date", error: "Newer than the file built from it" },
    SOURCES,
    codeTitle: "Makefile",
    pseudocode: text,
    fields: [
      {
        name: "edited",
        label: "Files you just edited",
        type: "text",
        hint: "Any of main.c, list.h and list.c, or none, or new for a first build.",
      },
      {
        name: "rules",
        label: "Makefile",
        type: "select",
        options: [
          ["full", "Lists every dependency"],
          ["missing", "Forgets that main.o needs list.h"],
        ],
      },
    ],
    presets: [
      { label: "Edit list.c", raw: { edited: "list.c", rules: "full" } },
      { label: "Edit list.h", raw: { edited: "list.h", rules: "full" } },
      { label: "First build", raw: { edited: "new", rules: "full" } },
      { label: "Nothing changed", raw: { edited: "none", rules: "full" } },
      { label: "Forgotten header", raw: { edited: "list.h", rules: "missing" } },
    ],
    parseInput(raw) {
      const words = String(raw.edited ?? "")
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean);
      const full = raw.rules !== "missing";
      if (words.length === 1 && ["none", "new"].includes(words[0]))
        return { ok: true, input: { edited: [], fresh: words[0] === "new", full } };
      const odd = words.find((w) => !SOURCES.includes(w));
      if (odd || !words.length)
        return {
          ok: false,
          error: odd ? `There is no source file called "${odd.slice(0, 20)}".` : "Name a file, or type none.",
        };
      return { ok: true, input: { edited: [...new Set(words)], fresh: false, full } };
    },
    generateSteps({ edited, fresh, full }) {
      const needs = rules(full);
      const time = {
        "main.c": 1,
        "list.h": 2,
        "list.c": 3,
        "main.o": fresh ? null : 4,
        "list.o": fresh ? null : 5,
        prog: fresh ? null : 6,
      };
      let clock = 6;
      let now = null;
      let why = null;
      let building = false;
      const built = [];
      const fine = [];
      for (const f of edited) time[f] = ++clock;
      const { steps, say } = Track(() => ({ needs, time, now, why, building, built, fine, edited }));
      say(
        fresh
          ? "Nothing has been built yet. make starts from the first rule: prog."
          : edited.length
          ? `You saved ${edited.join(" and ")}, so ${
              edited.length > 1 ? "their times are" : "its time is"
            } the newest. Now run make.`
          : "Nothing was edited. Run make anyway.",
        {},
        1
      );
      const visit = (target) => {
        for (const d of needs[target]) if (needs[d]) visit(d);
        now = target;
        why = needs[target].filter((d) => time[target] !== null && time[d] > time[target]);
        if (time[target] === null) say(`${target} does not exist, so it has to be built.`, {}, LINE[target]);
        else if (why.length)
          say(`${target} is older than ${why.join(" and ")}, so it is out of date.`, {}, LINE[target]);
        else {
          fine.push(target);
          return say(`${target} is newer than everything it needs. Leave it alone.`, {}, LINE[target]);
        }
        time[target] = ++clock;
        building = true;
        built.push(target);
        say(`Run its command. ${target} is now the newest file.`, {}, LINE[target] + 1);
        building = false;
      };
      visit("prog");
      now = null;
      why = null;
      const stale = !full && edited.includes("list.h");
      say(
        stale
          ? "make is happy, but main.o was compiled with the old list.h. It cannot check a dependency you did not write down."
          : built.length
          ? `Done. ${built.length} of 3 commands ran: ${built.join(", ")}.`
          : "make: 'prog' is up to date. No command ran.",
        { stale }
      );
      return steps;
    },
  };
})());
