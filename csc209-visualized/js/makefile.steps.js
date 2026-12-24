/* What make does after some files are edited. */
const Makefile = (VISUALIZATIONS.Makefile = (() => {
  const COMPLETE = [
    "prog: main.o list.o",
    "  gcc -o prog main.o list.o",
    "main.o: main.c list.h",
    "  gcc -c main.c",
    "list.o: list.c list.h",
    "  gcc -c list.c",
  ].join("\n");
  const MAKEFILES = { full: COMPLETE, missing: COMPLETE.replace("main.o: main.c list.h", "main.o: main.c") };
  const OWN = ["game: player.o map.o", "player.o: player.c size.h", "map.o: map.c size.h"].join("\n");
  const FILE = /^[\w.-]{1,14}$/;

  /** Reads "target: files it needs" lines. An indented line is the command of the rule above it. */
  const readRules = (text) => {
    const rules = [];
    for (const line of String(text ?? "").split("\n")) {
      if (!line.trim()) continue;
      if (/^\s/.test(line) && rules.length) {
        rules.at(-1).command = line.trim().slice(0, 60);
        continue;
      }
      const [target, needs, ...rest] = line.split(":").map((part) => part.trim());
      const short = line.trim().slice(0, 30);
      if (needs === undefined || rest.length || !FILE.test(target))
        return { error: `"${short}": write each rule like main.o: main.c list.h` };
      const files = [...new Set(needs.split(/\s+/).filter(Boolean))];
      const odd = files.find((f) => !FILE.test(f));
      if (odd) return { error: `"${odd.slice(0, 20)}" is not a file name this page can use.` };
      if (rules.some((r) => r.target === target)) return { error: `There are two rules for ${target}.` };
      rules.push({ target, needs: files, command: `(the command that makes ${target})` });
    }
    if (!rules.length) return { error: "Write at least one rule, like prog: main.o" };
    if (rules.length > 20) return { error: Parse.over(rules.length, 20, "rules") };
    const files = new Set(rules.flatMap((r) => [r.target, ...r.needs]));
    if (files.size > 40) return { error: Parse.over(files.size, 40, "files") };
    const needsOf = Object.fromEntries(rules.map((r) => [r.target, r.needs]));
    const circle = (file, above) =>
      above.includes(file) || (needsOf[file] || []).some((f) => circle(f, [...above, file]));
    const looped = rules.find((r) => circle(r.target, []));
    if (looped) return { error: `${looped.target} ends up needing itself, so make could never finish.` };
    return { rules };
  };
  const sourcesOf = (rules) => {
    const targets = rules.map((r) => r.target);
    return [...new Set(rules.flatMap((r) => r.needs))].filter((f) => !targets.includes(f));
  };

  const parseInput = (raw) => {
    const { rules, error } = readRules(MAKEFILES[raw.rules] ?? raw.own);
    if (error) return { ok: false, error };
    const sources = sourcesOf(rules);
    const words = String(raw.edited ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    const input = { rules, sources, edited: [], fresh: false, forgot: raw.rules === "missing" };
    if (words.length === 1 && ["none", "new"].includes(words[0]))
      return { ok: true, input: { ...input, fresh: words[0] === "new" } };
    const odd = words.find((w) => !sources.includes(w));
    if (odd) return { ok: false, error: `There is no source file called "${odd.slice(0, 20)}".` };
    if (!words.length) return { ok: false, error: "Name a file you edited, or type none." };
    return { ok: true, input: { ...input, edited: [...new Set(words)] } };
  };

  const generateSteps = ({ rules, sources, edited, fresh, forgot }) => {
    const needs = Object.fromEntries(rules.map((r) => [r.target, r.needs]));
    const goal = rules[0].target;
    const lineOf = (target) => 1 + 2 * rules.findIndex((r) => r.target === target);
    // Everything was built in a sensible order before you came along.
    const inOrder = [];
    const place = (file) => {
      (needs[file] || []).forEach(place);
      if (!inOrder.includes(file)) inOrder.push(file);
    };
    rules.forEach((r) => place(r.target));
    const time = {};
    let clock = 0;
    for (const file of [...sources, ...inOrder.filter((f) => needs[f])])
      time[file] = fresh && needs[file] ? null : ++clock;
    for (const file of edited) time[file] = ++clock;

    let now = null;
    let why = null;
    let building = false;
    const built = [];
    const fine = [];
    const { steps, say } = Track(() => ({
      needs,
      goal,
      sources,
      time,
      now,
      why,
      building,
      built,
      fine,
      edited,
    }));
    say(
      fresh
        ? `Nothing has been built yet. make starts from the first rule: ${goal}.`
        : edited.length
        ? `You saved ${edited.join(" and ")}, so ${
            edited.length > 1 ? "their times are" : "its time is"
          } the newest. Now run make.`
        : "Nothing was edited. Run make anyway.",
      {},
      1
    );
    const visit = (target) => {
      if (fine.includes(target) || built.includes(target)) return;
      needs[target].filter((f) => needs[f]).forEach(visit);
      now = target;
      why = needs[target].filter((f) => time[target] !== null && time[f] > time[target]);
      const line = lineOf(target);
      // make starts at the goal but works from the bottom up, so say why the first check is elsewhere.
      const isFirst = !built.length && !fine.length && target !== goal;
      const lead = isFirst ? `make wants ${goal}, so it first checks what ${goal} needs. ` : "";
      if (time[target] === null) say(`${lead}${target} does not exist, so it has to be built.`, {}, line);
      else if (why.length)
        say(`${lead}${target} is older than ${Draw.and(why)}, so it is out of date.`, {}, line);
      else {
        fine.push(target);
        return say(`${lead}${target} is newer than everything it needs. Leave it alone.`, {}, line);
      }
      time[target] = ++clock;
      building = true;
      built.push(target);
      say(`Run its command. ${target} is now the newest file.`, {}, line + 1);
      building = false;
    };
    visit(goal);
    now = null;
    why = null;
    const stale = forgot && edited.includes("list.h") ? "main.o" : null;
    const checked = built.length + fine.length;
    say(
      stale
        ? "make is happy, but main.o was compiled with the old list.h. It cannot check a dependency you did not write down."
        : built.length
        ? `Done. ${built.length} of ${checked} commands ran: ${Draw.some(built, 6)}.`
        : `make: '${goal}' is up to date. No command ran.`,
      { stale }
    );
    return steps;
  };

  return {
    colours: { active: "Being checked or built", done: "Up to date", error: "Older than a file it needs" },
    codeTitle: "Makefile",
    pseudocode: ({ rules }) =>
      rules.flatMap((r) => [`${r.target}: ${r.needs.join(" ")}`, `    ${r.command}`]),
    fields: [
      {
        name: "rules",
        label: "Makefile",
        type: "select",
        options: [
          ["full", "Lists every dependency"],
          ["missing", "Forgets that main.o needs list.h"],
          ["own", "Your own"],
        ],
      },
      {
        name: "own",
        label: "Your Makefile",
        type: "lines",
        rows: 6,
        hint: "One rule per line: the file to make, a colon, then the files it needs. The first rule is the goal.",
        when: ["rules", "own"],
      },
      {
        name: "edited",
        label: "Files you just edited",
        type: "text",
        hint: "File names, or none, or new for a first build.",
      },
    ],
    presets: [
      { label: "Edit list.c", raw: { edited: "list.c", rules: "full", own: OWN } },
      { label: "Edit list.h", raw: { edited: "list.h", rules: "full", own: OWN } },
      { label: "First build", raw: { edited: "new", rules: "full", own: OWN } },
      { label: "Nothing changed", raw: { edited: "none", rules: "full", own: OWN } },
      { label: "Forgotten header", raw: { edited: "list.h", rules: "missing", own: OWN } },
      { label: "Your own Makefile", raw: { edited: "size.h", rules: "own", own: OWN } },
    ],
    parseInput,
    generateSteps,
    readRules,
  };
})());
