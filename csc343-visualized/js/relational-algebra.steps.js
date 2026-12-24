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
  const test = (cond, cols, row) => {
    const [c, op, v] = cond.split(" ");
    const x = row[cols.indexOf(c)];
    return op === "=" ? String(x) === v : x >= +v;
  };
  const SYMBOL = {
    project: "\u03c0 project",
    select: "\u03c3 select",
    join: "\u22c8 join",
    minus: "\u2212 minus",
  };
  return {
    colours: { active: "This step, and the rows it keeps", done: "Already computed" },
    TABLES,
    QUERIES,
    fields: [
      { name: "min", label: "Pass mark", type: "text" },
      {
        name: "query",
        label: "Query",
        type: "select",
        options: Object.entries(QUERIES).map(([k, q]) => [k, q.label]),
      },
    ],
    presets: [
      { label: "Filter first", raw: { query: "best", min: "80", gone: "" } },
      { label: "Filter last", raw: { query: "late", min: "80", gone: "" } },
      { label: "Duplicates", raw: { query: "dup", min: "80", gone: "" } },
      { label: "Difference", raw: { query: "never", min: "80", gone: "" } },
    ],
    parseInput: (raw) =>
      QUERIES[raw.query]
        ? {
            ok: true,
            input: {
              query: raw.query,
              min: Math.round(raw.min ?? 80) || 80,
              gone: String(raw.gone ?? "")
                .split(" ")
                .filter(Boolean),
            },
          }
        : { ok: false, error: "Pick one of the queries." },
    generateSteps({ query, min = 80, gone = [] }) {
      const nodes = [];
      const label = QUERIES[query].label.replace("80", min);
      const mark = (tree) =>
        tree.map((x) => (Array.isArray(x) ? mark(x) : typeof x === "string" ? x.replace("80", min) : x));
      const build = ([op, arg, ...kids]) => {
        const node = { id: nodes.length, op, arg, kids: [], rows: null };
        nodes.push(node);
        node.kids = kids.map(build).map((k) => k.id);
        node.t = op === "table" ? arg : SYMBOL[op];
        node.note = Array.isArray(arg) ? arg.join(", ") : "";
        return node;
      };
      const root = build(mark(QUERIES[query].tree));
      let now = null;
      let inputs = [];
      let result = null;
      let marks = [];
      let biggest = 0;
      const { steps, say } = Track(() => ({ nodes, now, inputs, result, marks }));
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
          biggest = a.rows.length * b.rows.length;
          text = `\u22c8 pairs up rows with the same ${on.join(", ")}. It looked at ${a.rows.length} \u00d7 ${
            b.rows.length
          } = ${biggest} pairs and kept ${out.rows.length}.`;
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
      say(
        `The table at the top of the tree is the answer.${
          biggest ? ` The join looked at ${biggest} pairs of rows.` : ""
        }`
      );
      return steps;
    },
  };
})());
