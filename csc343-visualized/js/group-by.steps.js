/* One query, clause by clause, in the order SQL evaluates it. */
const GroupBy = (VISUALIZATIONS.GroupBy = (() => {
  const TOOK = [
    "Ana 263 85",
    "Ana 343 91",
    "Bo 343 48",
    "Cy 263 77",
    "Cy 343 NULL",
    "Di 343 62",
    "Di 369 45",
  ];
  const TABLE = TOOK.join("\n");

  /** Reads lines like "Ana 263 85". Returns { rows } or { error }. */
  const readRows = (text) => {
    const lines = String(text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const over = Parse.over(lines.length, 200, "rows");
    if (over) return { error: over };
    const rows = [];
    for (const line of lines) {
      const m = line.match(/^([A-Za-z]\w{0,9})[\s,]+(\w{1,8})[\s,]+(\d{1,3}|null)$/i);
      if (!m || +m[3] > 100)
        return {
          error: `"${line.slice(0, 24)}": write a student, a course and a grade up to 100, like Eli 369 74.`,
        };
      rows.push([m[1], m[2], /null/i.test(m[3]) ? null : +m[3]]);
    }
    return { rows };
  };
  const ORDER = ["FROM", "WHERE", "GROUP BY", "HAVING", "SELECT"];
  const avg = (rows) => {
    const v = rows.map((r) => r[2]).filter((g) => g !== null);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
  };
  return {
    colours: {
      active: "The clause running now",
      done: "Every second group, to tell them apart",
      error: "Filtered out",
    },
    fields: [
      {
        name: "min",
        label: "WHERE grade is at least",
        type: "text",
        hint: "A number, or empty for no WHERE.",
      },
      {
        name: "by",
        label: "GROUP BY",
        type: "select",
        options: [
          ["course", "course"],
          ["student", "student"],
        ],
      },
      {
        name: "count",
        label: "HAVING at least this many rows",
        type: "text",
        hint: "A number, or empty for no HAVING.",
      },
      {
        name: "table",
        label: "Rows of Took",
        type: "lines",
        rows: 7,
        hint: "A student, a course and a grade on each line. The grade can be NULL.",
      },
    ],
    presets: [
      { label: "Just groups", raw: { min: "", by: "course", count: "", table: TABLE } },
      { label: "WHERE", raw: { min: "50", by: "course", count: "", table: TABLE } },
      { label: "HAVING", raw: { min: "", by: "course", count: "2", table: TABLE } },
      { label: "Both", raw: { min: "70", by: "course", count: "2", table: TABLE } },
      { label: "Everything filtered out", raw: { min: "95", by: "student", count: "", table: TABLE } },
    ],
    parseInput(raw) {
      const read = (t, name, hi) =>
        String(t ?? "").trim() === "" ? { value: null } : Parse.whole(t, { name, lo: 0, hi });
      const min = read(raw.min, "The grade", 100);
      const count = read(raw.count, "The count", 9);
      const table = readRows(raw.table);
      const error = min.error || count.error || table.error;
      return error
        ? { ok: false, error }
        : { ok: true, input: { min: min.value, by: raw.by, count: count.value, table: table.rows } };
    },
    generateSteps({ min, by, count, table }) {
      const key = by === "course" ? 1 : 0;
      const text = {
        SELECT: `${by}, COUNT(*), AVG(grade)`,
        FROM: "Took",
        WHERE: min === null ? null : `grade >= ${min}`,
        "GROUP BY": by,
        HAVING: count === null ? null : `COUNT(*) >= ${count}`,
      };
      let clause = null;
      let drop = [];
      let groups = null;
      let gone = [];
      let out = null;
      let rows = table.map((r, i) => ({ id: i, r }));
      const { steps, say } = Track(() => ({ text, clause, rows, drop, groups, gone, out, key }));
      say("SELECT is written first but runs last. Follow the clauses in the order they really happen.");
      clause = "FROM";
      say(`FROM: take all ${rows.length} row${rows.length === 1 ? "" : "s"} of Took.`);
      if (min !== null) {
        clause = "WHERE";
        drop = rows.filter((x) => x.r[2] === null || x.r[2] < min).map((x) => x.id);
        const nul = drop.some((i) => table[i][2] === null);
        say(
          `WHERE looks at one row at a time and drops ${drop.length}.${
            nul ? ` NULL >= ${min} is unknown, not true, so that row goes too.` : ""
          }`
        );
        rows = rows.filter((x) => !drop.includes(x.id));
        drop = [];
      }
      clause = "GROUP BY";
      const names = [...new Set(rows.map((x) => x.r[key]))].sort();
      groups = names;
      rows = names.flatMap((n) => rows.filter((x) => x.r[key] === n));
      say(
        names.length
          ? `GROUP BY: rows with the same ${by} go together. From here on there are ${names.length} group${
              names.length === 1 ? "" : "s"
            }, not rows.`
          : "GROUP BY: no rows are left, so there are no groups."
      );
      if (count !== null) {
        clause = "HAVING";
        gone = names.filter((n) => rows.filter((x) => x.r[key] === n).length < count);
        // A group that was big enough until WHERE threw out some of its rows.
        const before = (n) => table.filter((r) => r[key] === n).length;
        const shrunk = gone.find((n) => before(n) >= count);
        say(
          shrunk
            ? `HAVING looks at whole groups. ${shrunk} had ${before(shrunk)} rows, but WHERE left only ${
                rows.filter((x) => x.r[key] === shrunk).length
              }. HAVING counts what is left, so ${gone.length > 1 ? `${Draw.and(gone)} go` : "it goes"}.`
            : gone.length
            ? `HAVING looks at whole groups. ${Draw.and(gone)} ${
                gone.length > 1 ? "have" : "has"
              } fewer than ${count} rows, so all of ${gone.length > 1 ? "them go" : "it goes"}.`
            : "HAVING looks at whole groups. Every group passes."
        );
        rows = rows.filter((x) => !gone.includes(x.r[key]));
        groups = names.filter((n) => !gone.includes(n));
        gone = [];
      }
      clause = "SELECT";
      out = groups.map((n) => {
        const g = rows.filter((x) => x.r[key] === n).map((x) => x.r);
        return [n, g.length, avg(g) ?? "NULL"];
      });
      const nul = rows.some((x) => x.r[2] === null);
      say(
        out.length
          ? `SELECT: each group becomes one row.${
              nul ? " COUNT(*) counts the row with a NULL grade, but AVG skips it." : ""
            }`
          : "SELECT: no groups, so the result has no rows."
      );
      return steps;
    },
  };
})());
