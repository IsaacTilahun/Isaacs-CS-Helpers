/* Evaluate a query tree from the leaves up. */
const RelationalAlgebra = (VISUALIZATIONS.RelationalAlgebra = (() => {
  const TABLES = {
    Student: {
      cols: ["sid", "name"],
      rows: [
        [1, "Ana"],
        [2, "Bo"],
        [3, "Cy"],
        [4, "Di"],
      ],
    },
    Took: {
      cols: ["sid", "course", "grade"],
      rows: [
        [1, "263", 85],
        [1, "343", 91],
        [2, "343", 68],
        [3, "263", 77],
        [3, "343", 88],
      ],
    },
  };
  /* The query people start from when they write their own. */
  const OWN = "project name (Student join (select grade < 80 (Took)))";
  // Trees are written as [operator, argument, ...children].
  const QUERIES = {
    best: {
      label: "Names with 80 or more in 343",
      tree: [
        "project",
        ["name"],
        [
          "join",
          null,
          ["table", "Student"],
          ["select", ["course = 343", "grade \u2265 80"], ["table", "Took"]],
        ],
      ],
    },
    late: {
      label: "The same, filtering last",
      tree: [
        "project",
        ["name"],
        [
          "select",
          ["course = 343", "grade \u2265 80"],
          ["join", null, ["table", "Student"], ["table", "Took"]],
        ],
      ],
    },
    dup: { label: "Which courses were taken", tree: ["project", ["course"], ["table", "Took"]] },
    never: {
      label: "Who never took 263",
      tree: [
        "minus",
        null,
        ["project", ["sid"], ["table", "Student"]],
        ["project", ["sid"], ["select", ["course = 263"], ["table", "Took"]]],
      ],
    },
  };
  const COMPARE = {
    "=": (x, v) => String(x).toLowerCase() === v.toLowerCase(),
    "\u2260": (x, v) => String(x).toLowerCase() !== v.toLowerCase(),
    "\u2265": (x, v) => +x >= +v,
    "\u2264": (x, v) => +x <= +v,
    ">": (x, v) => +x > +v,
    "<": (x, v) => +x < +v,
  };
  const test = (cond, cols, row) => {
    const [c, op, v] = cond.split(" ");
    return COMPARE[op](row[cols.indexOf(c)], v);
  };

  /**
   * Reads a typed query, such as: project name (select grade >= 80 (Student join Took))
   * Returns { tree } in the form above, or { error }.
   */
  const readQuery = (text) => {
    const words = String(text ?? "")
      .replace(/\u03c0/g, " project ")
      .replace(/\u03c3/g, " select ")
      .replace(/\u22c8/g, " join ")
      .replace(/\u222a/g, " union ")
      .replace(/\u2227|&&/g, " and ")
      .replace(/(^|[\s)])-(?=[\s(]|$)/g, "$1 minus ")
      .replace(/!=|<>/g, " \u2260 ")
      .replace(/>=/g, " \u2265 ")
      .replace(/<=/g, " \u2264 ")
      .replace(/([()=<>,'"\u2212])/g, (c) => (/['"]/.test(c) ? " " : c === "\u2212" ? " minus " : ` ${c} `))
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return { error: "Type a query, like project name (Student)." };
    if (words.length > 80) return { error: Parse.over(words.length, 80, "words") };
    let at = 0;
    const next = () => words[at]?.toLowerCase();
    const fail = (message) => {
      throw new Error(message);
    };
    const expect = (word) =>
      next() === word ? at++ : fail(`There should be a "${word}" after "${words[at - 1]}".`);
    const column = (cols) => {
      const c = next();
      if (!cols.includes(c)) fail(`There is no column "${c ?? ""}" there. You can use ${cols.join(", ")}.`);
      at++;
      return c;
    };
    const inBrackets = () => {
      expect("(");
      const inside = expression();
      expect(")");
      return inside;
    };
    /** Columns come before the table they belong to, so read past them and come back. */
    const withColumns = (read) => {
      const from = at;
      while (at < words.length && !["(", "project", "select"].includes(next())) at++;
      if (at === words.length) fail(`Put what "${words[from - 1]}" works on in brackets, like (Student).`);
      const start = at;
      const kid = term();
      const end = at;
      at = from;
      const list = [read(kid.cols)];
      while (["and", ","].includes(next())) {
        at++;
        list.push(read(kid.cols));
      }
      if (at !== start) fail(`I did not expect "${words[at]}" there.`);
      at = end;
      return { list, kid };
    };
    const term = () => {
      if (next() === "(") return inBrackets();
      if (next() === "project") {
        at++;
        const { list, kid } = withColumns(column);
        return { cols: [...new Set(list)], tree: ["project", [...new Set(list)], kid.tree] };
      }
      if (next() === "select") {
        at++;
        const { list, kid } = withColumns((cols) => {
          const c = column(cols);
          const op = words[at++];
          if (!COMPARE[op]) fail(`After ${c} there should be a comparison, like ${c} = 1.`);
          const v = words[at++];
          if (v === undefined || v === "(") fail(`Compare ${c} with something, like ${c} ${op} 1.`);
          return `${c} ${op} ${v}`;
        });
        return { cols: kid.cols, tree: ["select", list, kid.tree] };
      }
      const name = Object.keys(TABLES).find((t) => t.toLowerCase() === next());
      if (!name) fail(`I do not know "${words[at] ?? "the end"}". The tables are Student and Took.`);
      at++;
      return { cols: TABLES[name].cols, tree: ["table", name] };
    };
    const expression = () => {
      let left = term();
      while (["join", "minus", "union"].includes(next())) {
        const op = words[at++].toLowerCase();
        const right = term();
        const shared = left.cols.filter((c) => right.cols.includes(c));
        if (op === "join" && !shared.length) fail("A join needs a column that both sides have, such as sid.");
        if (op !== "join" && left.cols.join() !== right.cols.join())
          fail(`Both sides of ${op} need the same columns. These have ${left.cols} and ${right.cols}.`);
        const cols =
          op === "join" ? [...left.cols, ...right.cols.filter((c) => !shared.includes(c))] : left.cols;
        left = { cols, tree: [op, null, left.tree, right.tree] };
      }
      return left;
    };
    try {
      const { tree } = expression();
      if (at < words.length) fail(`I did not expect "${words[at]}" there.`);
      return { tree };
    } catch (e) {
      return { error: e.message.slice(0, 160) };
    }
  };
  const SYMBOL = {
    project: "\u03c0 project",
    select: "\u03c3 select",
    join: "\u22c8 join",
    minus: "\u2212 minus",
    union: "\u222a union",
  };
  return {
    colours: { active: "This step, and the rows it keeps", done: "Already computed" },
    TABLES,
    QUERIES,
    readQuery,
    fields: [
      { name: "min", label: "Pass mark", type: "text" },
      {
        name: "query",
        label: "Query",
        type: "select",
        options: [...Object.entries(QUERIES).map(([k, q]) => [k, q.label]), ["own", "Your own query"]],
      },
      {
        name: "own",
        label: "Your query",
        type: "text",
        hint: "Use project, select, join, minus and union. Put what each one works on in brackets.",
        when: ["query", "own"],
      },
    ],
    presets: [
      { label: "Filter first", raw: { query: "best", min: "80", gone: "", own: OWN } },
      { label: "Filter last", raw: { query: "late", min: "80", gone: "", own: OWN } },
      { label: "Duplicates", raw: { query: "dup", min: "80", gone: "", own: OWN } },
      { label: "Difference", raw: { query: "never", min: "80", gone: "", own: OWN } },
      { label: "Your own query", raw: { query: "own", min: "80", gone: "", own: OWN } },
    ],
    parseInput(raw) {
      const min = Math.round(raw.min ?? 80) || 80;
      /** Puts the chosen pass mark into a query that says 80. */
      const mark = (x) => (Array.isArray(x) ? x.map(mark) : typeof x === "string" ? x.replace("80", min) : x);
      const known = QUERIES[raw.query];
      // Filtering last is worth comparing with filtering first.
      const rival = raw.query === "late" ? mark(QUERIES.best.tree) : null;
      const { tree, error } = known ? { tree: mark(known.tree) } : readQuery(raw.own);
      if (error) return { ok: false, error };
      const gone = String(raw.gone ?? "")
        .split(" ")
        .filter(Boolean);
      return { ok: true, input: { tree, label: known ? mark(known.label) : "Your query", gone, rival } };
    },
    generateSteps({ tree, label, gone = [], rival }) {
      const nodes = [];
      const build = ([op, arg, ...kids]) => {
        const node = { id: nodes.length, op, arg, kids: [], rows: null };
        nodes.push(node);
        node.kids = kids.map(build).map((k) => k.id);
        node.t = op === "table" ? arg : SYMBOL[op];
        node.note = Array.isArray(arg) ? arg.join(", ") : "";
        return node;
      };
      const root = build(tree);
      let now = null;
      let inputs = [];
      let result = null;
      let marks = [];
      let pairs = 0; // how many pairs of rows the joins looked at
      const { steps, say } = Track(() => ({ nodes, now, inputs, result, marks, pairs }));
      say(`${label}. Start at the bottom of the tree, where the tables are.`);
      const run = (id) => {
        const nd = nodes[id];
        const ins = nd.kids.map(run);
        now = id;
        marks = [];
        inputs = ins;
        let out, text;
        if (nd.op === "table") {
          out = {
            name: nd.arg,
            cols: TABLES[nd.arg].cols,
            rows: TABLES[nd.arg].rows.filter((r) => !gone.includes(r.join("|"))),
          };
          text = `Start with the ${nd.arg} table: ${out.rows.length} row${out.rows.length === 1 ? "" : "s"}.`;
        } else if (nd.op === "select") {
          const [a] = ins;
          const keep = a.rows.map((r) => nd.arg.every((c) => test(c, a.cols, r)));
          marks = keep;
          out = { cols: a.cols, rows: a.rows.filter((_, i) => keep[i]) };
          text = `\u03c3 keeps the rows where ${nd.arg.join(" and ")}: ${out.rows.length} of ${
            a.rows.length
          }.`;
        } else if (nd.op === "project") {
          const [a] = ins;
          const idx = nd.arg.map((c) => a.cols.indexOf(c));
          const all = a.rows.map((r) => idx.map((i) => r[i]));
          out = {
            cols: nd.arg,
            rows: all.filter((r, i) => all.findIndex((q) => q.join() === r.join()) === i),
          };
          const lost = all.length - out.rows.length;
          text = `\u03c0 keeps only the column${nd.arg.length > 1 ? "s" : ""} ${nd.arg.join(", ")}.${
            lost
              ? ` ${lost} repeated row${lost > 1 ? "s" : ""} disappear${
                  lost > 1 ? "" : "s"
                }, because a relation is a set.`
              : ""
          }`;
        } else if (nd.op === "join") {
          const [a, b] = ins;
          const on = a.cols.filter((c) => b.cols.includes(c));
          const extra = b.cols.filter((c) => !on.includes(c));
          out = { cols: [...a.cols, ...extra], rows: [] };
          for (const r of a.rows)
            for (const q of b.rows)
              if (on.every((c) => r[a.cols.indexOf(c)] === q[b.cols.indexOf(c)]))
                out.rows.push([...r, ...extra.map((c) => q[b.cols.indexOf(c)])]);
          const looked = a.rows.length * b.rows.length;
          pairs += looked;
          text = `\u22c8 pairs up rows with the same ${on.join(", ")}. It looked at ${a.rows.length} \u00d7 ${
            b.rows.length
          } = ${looked} pairs and kept ${out.rows.length}.`;
        } else if (nd.op === "union") {
          const [a, b] = ins;
          const all = [...a.rows, ...b.rows];
          out = {
            cols: a.cols,
            rows: all.filter((r, i) => all.findIndex((q) => q.join() === r.join()) === i),
          };
          text = `Put the rows of both sides together. ${out.rows.length} different rows remain.`;
        } else {
          const [a, b] = ins;
          const gone = new Set(b.rows.map((r) => r.join()));
          marks = a.rows.map((r) => !gone.has(r.join()));
          out = { cols: a.cols, rows: a.rows.filter((r) => !gone.has(r.join())) };
          text = `Take the left rows and remove every one that is also on the right. ${out.rows.length} remain.`;
        }
        result = out;
        nd.rows = out.rows.length;
        say(text);
        return out;
      };
      run(root.id);
      now = null;
      inputs = [];
      const other = rival && this.generateSteps({ tree: rival, label, gone }).at(-1).state.pairs;
      say(
        `The table at the top of the tree is the answer.${
          other !== null && other < pairs
            ? ` It is the same answer as filtering first, but the join looked at ${pairs} pairs instead of ${other}.`
            : pairs
            ? ` Joining looked at ${pairs} pairs of rows.`
            : ""
        }`
      );
      return steps;
    },
  };
})());
