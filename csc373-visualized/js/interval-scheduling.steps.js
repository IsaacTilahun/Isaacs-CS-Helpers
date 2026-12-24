/* Greedy choices of activities, by three different rules. */
const IntervalScheduling = (VISUALIZATIONS.IntervalScheduling = (() => {
  const RULES = {
    finish: ["Finishes first", (a) => a.f, "finishes at"],
    start: ["Starts first", (a) => a.s, "starts at"],
    short: ["Shortest", (a) => a.f - a.s, "has length"],
  };
  const most = (list) => {
    let n = 0;
    let end = -Infinity;
    for (const a of [...list].sort((p, q) => p.f - q.f)) if (a.s >= end) n++, (end = a.f);
    return n;
  };
  return {
    colours: { active: "Being considered and taken", done: "Chosen", error: "Overlaps a chosen one" },
    fields: [
      {
        name: "list",
        label: "Activities",
        type: "text",
        hint: "Start and end, such as 1-4 3-5. Times go up to 99.",
      },
      {
        name: "rule",
        label: "Pick the one that",
        type: "select",
        options: [
          ["finish", "finishes first"],
          ["start", "starts first"],
          ["short", "is shortest"],
        ],
      },
    ],
    presets: [
      { label: "Finishes first", raw: { list: "1-4 3-5 0-6 5-7 3-9 6-10 8-11 8-12 12-14", rule: "finish" } },
      { label: "Starts first", raw: { list: "0-12 1-3 4-6 7-9", rule: "start" } },
      { label: "Shortest", raw: { list: "0-6 5-8 7-13", rule: "short" } },
    ],
    parseInput(raw) {
      const list = [];
      for (const p of String(raw.list ?? "")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)) {
        const m = p.match(/^(\d{1,2})-(\d{1,2})$/);
        if (!m)
          return {
            ok: false,
            error: `Cannot read "${p.slice(0, 10)}". Write a start and an end up to 99, such as 3-5.`,
          };
        if (+m[1] >= +m[2]) return { ok: false, error: `${p} ends before it starts.` };
        list.push({ s: +m[1], f: +m[2] });
      }
      if (!list.length) return { ok: false, error: "Enter at least one activity, such as 3-5." };
      return list.length > 26
        ? { ok: false, error: Parse.over(list.length, 26, "activities") }
        : { ok: true, input: { list, rule: raw.rule } };
    },
    generateSteps({ list, rule }) {
      const [name, key, verb] = RULES[rule];
      const acts = list
        .map((a, i) => ({ ...a, id: i }))
        .sort((a, b) => key(a) - key(b) || a.f - b.f || a.id - b.id)
        .map((a, i) => ({ ...a, name: String.fromCharCode(65 + i), st: "" }));
      let now = null;
      let clash = null;
      const { steps, say } = Track(() => ({ acts, now, clash, rule }));
      say(
        `Do as many activities as you can, one at a time. They are sorted by this rule: ${name.toLowerCase()}.`
      );
      for (const a of acts) {
        now = a.name;
        const hit = acts.find((b) => b.st === "in" && a.s < b.f && b.s < a.f);
        clash = hit ? hit.name : null;
        a.st = hit ? "out" : "in";
        say(
          hit
            ? `${a.name} overlaps ${hit.name}, which is already chosen. Skip it.`
            : rule === "finish"
            ? `${a.name} fits. Of what is left it finishes earliest, at ${a.f}, so it leaves the most time for the rest. Take it.`
            : `${a.name} ${verb} ${key(a)}, and it fits. Take it.`
        );
      }
      now = clash = null;
      const got = acts.filter((a) => a.st === "in").length;
      const best = most(list);
      // A better choice, found with the rule that works.
      const better = [];
      for (const a of [...acts].sort((x, y) => x.f - y.f))
        if (!better.length || a.s >= better.at(-1).f) better.push(a);
      say(
        got === best
          ? `${got} chosen. ${
              rule === "finish"
                ? "No other choice can do better."
                : `That is the best possible here, but this rule does not always manage it.`
            }`
          : `Only ${Draw.some(acts.filter((a) => a.st === "in").map((a) => a.name))} chosen, but ${Draw.some(
              better.map((a) => a.name)
            )} would give ${best}. One counterexample is enough: this rule is wrong.`,
        { bad: got < best, better: got < best ? better.map((a) => a.name) : [] }
      );
      return steps;
    },
  };
})());
