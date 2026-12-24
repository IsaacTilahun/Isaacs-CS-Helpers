/* 3SAT to independent set: a triangle per clause, an edge per contradiction. */
const Reduction = (VISUALIZATIONS.Reduction = (() => {
  const NOT = "\u00ac";
  const neg = (l) => (l[0] === NOT ? l[1] : NOT + l);
  return {
    colours: { active: "Picked, or just drawn", done: "True", error: "Cannot be satisfied" },
    neg,
    fields: [
      {
        name: "clauses",
        label: "Clauses",
        type: "lines",
        rows: 4,
        hint: "One per line, 1 to 3 letters each. a b -c means a or b or not c.",
      },
    ],
    presets: [
      { label: "Two clauses", raw: { clauses: "a b -c\n-a c b" } },
      { label: "Three clauses", raw: { clauses: "a b c\n-a -b c\n-a b -c" } },
      { label: "No solution", raw: { clauses: "a b\na -b\n-a b\n-a -b" } },
    ],
    parseInput(raw) {
      const out = [];
      for (const line of String(raw.clauses ?? "")
        .toLowerCase()
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)) {
        const p = line
          .replace(/[\u2212\u00ac!~]\s*/g, "-")
          .split(/[\s,]+/)
          .filter(Boolean);
        const odd = p.find((x) => !/^-?[a-z]$/.test(x));
        if (odd)
          return {
            ok: false,
            error: `Cannot read "${odd.slice(0, 10)}". Use single letters, with - for "not".`,
          };
        if (p.length > 3)
          return { ok: false, error: `"${line.slice(0, 20)}" has ${p.length} parts. Use at most 3.` };
        if (new Set(p).size < p.length) return { ok: false, error: `"${line}" says the same thing twice.` };
        out.push(p.map((x) => x.replace("-", NOT)));
      }
      if (!out.length) return { ok: false, error: "Enter at least one clause, such as a b -c." };
      return out.length > 12
        ? { ok: false, error: Parse.over(out.length, 12, "clauses") }
        : { ok: true, input: { clauses: out } };
    },
    generateSteps({ clauses }) {
      const V = clauses.flatMap((c, i) => c.map((l, j) => ({ id: `${i}.${j}`, i, j, l })));
      const k = clauses.length;
      let shown = 0;
      let links = [];
      let fresh = null;
      let set = [];
      let truth = null;
      let failed = false;
      const { steps, say } = Track(() => ({ clauses, V, shown, links, fresh, set, truth, failed }));
      const text = (c) => c.join(" or ");
      say(
        `Can this formula be made true? Every clause (line) needs at least one true literal. Turn it into a graph question.`
      );
      clauses.forEach((c, i) => {
        shown = i + 1;
        say(
          `Clause ${i + 1}, "${text(c)}": one vertex for each literal${
            c.length > 1 ? ", all joined to each other. So only one of them can be picked" : ""
          }.`
        );
      });
      for (const u of V) for (const v of V) if (u.i < v.i && u.l === neg(v.l)) links.push([u.id, v.id]);
      fresh = "links";
      say(
        links.length
          ? `Join every literal to its opposite. ${
              links.length === 1 ? "This edge means" : `These ${links.length} edges mean`
            } you can never pick both a and ${NOT}a.`.replace(/both a and \u00aca/, () => {
              const l = V.find((q) => q.id === links[0][0]).l;
              return `both ${l} and ${neg(l)}`;
            })
          : "Join every literal to its opposite. There are none here."
      );
      fresh = null;
      say(
        `Now ask the graph question: are there ${k} vertices with no edge between them? That means one from each clause, and no contradictions.`
      );
      // Try one vertex per clause, in order, backing up when stuck.
      const pairs = new Set(links.flatMap(([a, b]) => [`${a} ${b}`, `${b} ${a}`]));
      const joined = (a, b) => pairs.has(`${a} ${b}`);
      const pick = (i, got) => {
        if (i === k) return got;
        for (const v of V.filter((q) => q.i === i))
          if (!got.some((g) => joined(g, v.id))) {
            const r = pick(i + 1, [...got, v.id]);
            if (r) return r;
          }
        return null;
      };
      const found = pick(0, []);
      if (!found) {
        failed = true;
        say(`No. Every way to pick one vertex from each clause includes two that are joined.`);
        say("So the formula cannot be made true either. The two questions always have the same answer.");
        return steps;
      }
      found.forEach((id, i) => {
        set.push(id);
        const v = V.find((q) => q.id === id);
        say(
          i
            ? `Pick ${v.l} from clause ${i + 1}. It has no edge to the ones already picked.`
            : `One such set, found by trying combinations: pick ${v.l} from clause 1.`
        );
      });
      truth = {};
      for (const id of found) {
        const l = V.find((q) => q.id === id).l;
        truth[l.at(-1)] = l[0] !== NOT;
      }
      const free = [...new Set(V.map((v) => v.l.at(-1)))].filter((x) => !(x in truth)).sort();
      say(
        `Read the answer back: ${Draw.some(
          Object.entries(truth)
            .sort()
            .map(([x, t]) => `${x} is ${t}`),
          6
        )}.${free.length ? ` ${Draw.and(free)} can be anything.` : ""} Every clause is true.`
      );
      say("So anyone who can solve independent set quickly can solve 3SAT quickly too.");
      return steps;
    },
  };
})());
