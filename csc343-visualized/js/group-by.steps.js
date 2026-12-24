/* One query, clause by clause, in the order SQL evaluates it. */
const GroupBy = (VISUALIZATIONS.GroupBy = (() => {
  const ROWS = [
    ["Ana", "263", 85],
    ["Ana", "343", 91],
    ["Bo", "343", 48],
    ["Cy", "263", 77],
    ["Cy", "343", null],
    ["Di", "343", 62],
    ["Di", "369", 45],
  ];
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
    ROWS,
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
    ],
    presets: [
      { label: "Just groups", raw: { min: "", by: "course", count: "", gone: "" } },
      { label: "WHERE", raw: { min: "50", by: "course", count: "", gone: "" } },
      { label: "HAVING", raw: { min: "", by: "course", count: "2", gone: "" } },
      { label: "Both", raw: { min: "50", by: "course", count: "2", gone: "" } },
      { label: "Everything filtered out", raw: { min: "95", by: "student", count: "", gone: "" } },
    ],
    parseInput(raw) {
      const read = (t, name, hi) =>
        String(t ?? "").trim() === "" ? { value: null } : Parse.whole(t, { name, lo: 0, hi });
      const min = read(raw.min, "The grade", 100);
      const count = read(raw.count, "The count", 9);
      return min.error || count.error
        ? { ok: false, error: min.error || count.error }
        : {
            ok: true,
            input: {
              min: min.value,
              by: raw.by,
              count: count.value,
              gone: String(raw.gone ?? "")
                .split(" ")
                .filter(Boolean)
                .map(Number),
            },
          };
    },
    generateSteps({ min, by, count, gone: cut = [] }) {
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
      let rows = ROWS.map((r, i) => ({ id: i, r })).filter((x) => !cut.includes(x.id));
      const { steps, say } = Track(() => ({ text, clause, rows, drop, groups, gone, out, key }));
      say("SELECT is written first but runs last. Follow the clauses in the order they really happen.");
      clause = "FROM";
      say(`FROM: take all ${rows.length} row${rows.length === 1 ? "" : "s"} of Took.`);
      if (min !== null) {
        clause = "WHERE";
        drop = rows.filter((x) => x.r[2] === null || x.r[2] < min).map((x) => x.id);
        const nul = drop.some((i) => ROWS[i][2] === null);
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
        say(
          gone.length
            ? `HAVING looks at whole groups. ${gone.join(" and ")} ${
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
