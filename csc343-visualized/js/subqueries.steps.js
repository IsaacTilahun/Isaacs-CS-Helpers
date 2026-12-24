/* Outer rows one at a time, with the inner query run beside each of them. */
const Subqueries = (VISUALIZATIONS.Subqueries = (() => {
  const TOOK = [
    ["Ana", "263", 90],
    ["Bo", "263", 82],
    ["Ana", "343", 60],
    ["Bo", "343", 70],
    ["Cy", "343", 50],
  ];
  const STUDENTS = ["Ana", "Bo", "Cy", "Di"];
  const mean = (v) => Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10;
  const QUERIES = {
    once: {
      label: "Runs once",
      sql: [
        "SELECT student, grade FROM Took",
        "WHERE grade > (SELECT AVG(grade)",
        "               FROM Took);",
      ],
    },
    each: {
      label: "Runs for every row",
      sql: [
        "SELECT student, course FROM Took t",
        "WHERE grade > (SELECT AVG(grade) FROM Took",
        "               WHERE course = t.course);",
      ],
    },
    exists: {
      label: "NOT EXISTS",
      sql: [
        "SELECT name FROM Student s",
        "WHERE NOT EXISTS (SELECT * FROM Took",
        "                  WHERE student = s.name);",
      ],
    },
    notin: {
      label: "NOT IN, with a NULL",
      sql: [
        "SELECT name FROM Student",
        "WHERE name NOT IN (SELECT student",
        "                   FROM Took);",
      ],
    },
  };
  return {
    colours: { active: "The rows being compared", done: "Kept", error: "Unknown, because of a NULL" },
    TOOK,
    STUDENTS,
    codeTitle: "Query",
    pseudocode: ({ query }) => QUERIES[query].sql,
    fields: [
      {
        name: "query",
        label: "Query",
        type: "select",
        options: Object.entries(QUERIES).map(([k, q]) => [k, q.label]),
      },
    ],
    presets: Object.entries(QUERIES).map(([k, q]) => ({ label: q.label, raw: { query: k, gone: "" } })),
    parseInput: (raw) =>
      QUERIES[raw.query]
        ? { ok: true, input: { query: raw.query, gone: Live.words(raw.gone).map(Number) } }
        : { ok: false, error: "Pick one of the queries." },
    generateSteps({ query, gone = [] }) {
      const grades = query === "once" || query === "each";
      const all = query === "notin" ? [...TOOK, [null, "263", 55]] : TOOK;
      const ids = all.map((_, j) => j).filter((j) => !gone.includes(j));
      const inner = ids.map((j) => all[j]);
      const outer = grades ? inner.map((r) => [...r]) : STUDENTS.map((s) => [s]);
      const listed = [...new Set(inner.map((r) => r[0]))];
      const hole = listed.includes(null);
      const names = listed.map((s) => s ?? "NULL");
      let i = -1;
      let used = [];
      let value = null;
      let runs = 0;
      let verdict = null;
      const out = [];
      const done = {};
      const { steps, say } = Track(() => ({
        query,
        sql: QUERIES[query].sql,
        outer,
        inner,
        ids,
        i,
        used,
        value,
        runs,
        verdict,
        out,
        done,
      }));
      say(
        {
          once: "Who beat the overall average? The inner query does not mention the outer row.",
          each: "Who beat the average of that course? The inner query mentions t, the outer row.",
          exists: "Which students took nothing? For each student, look for a row of theirs.",
          notin: `Which students are not in the list? ${
            hole
              ? "The list has a NULL in it, from a row with no student."
              : "This time every row has a student."
          }`,
        }[query]
      );
      if (query === "once") {
        used = inner.map((_, j) => j);
        value = mean(inner.map((r) => r[2]));
        runs = 1;
        say(`Run the inner query once. The average is ${value}. Now it is just a number.`);
        used = [];
      }
      if (query === "notin") {
        used = inner.map((_, j) => j);
        value = names.join(", ");
        runs = 1;
        say(`Run the inner query once. The list is ${names.join(", ")}.`);
        used = [];
      }
      outer.forEach((r, j) => {
        i = j;
        verdict = null;
        if (query === "each") {
          used = inner.map((q, k) => (q[1] === r[1] ? k : -1)).filter((k) => k >= 0);
          value = mean(used.map((k) => inner[k][2]));
          runs++;
          say(
            `${r[0]} took ${r[1]}. Run the inner query${j ? " again" : ""}, with only the ${
              r[1]
            } rows. The average is ${value}.`
          );
        } else if (query === "exists") {
          used = inner.map((q, k) => (q[0] === r[0] ? k : -1)).filter((k) => k >= 0);
          runs++;
          value = used.length ? `${used.length} row${used.length > 1 ? "s" : ""}` : "no rows";
        }
        let ok, why;
        if (grades) {
          ok = r[2] > value;
          why = `${r[2]} > ${value} is ${ok}, so ${r[0]}'s row ${ok ? "is in" : "is out"}.`;
        } else if (query === "exists") {
          ok = !used.length;
          why = ok
            ? `The inner query finds nothing for ${r[0]}, so NOT EXISTS is true. ${r[0]} is in.`
            : `The inner query finds ${value} for ${r[0]}, so ${r[0]} is out.`;
        } else {
          const there = listed.includes(r[0]);
          ok = !there && !hole;
          why = there
            ? `${r[0]} is in the list, so ${r[0]} is out.`
            : hole
            ? `Is ${r[0]} different from NULL? Unknown. So NOT IN is unknown, not true, and ${r[0]} is left out as well.`
            : `${r[0]} is not in the list, so ${r[0]} is in.`;
        }
        verdict = ok ? "in" : query === "notin" && !listed.includes(r[0]) ? "unknown" : "out";
        done[j] = verdict;
        if (ok) out.push(query === "each" ? [r[0], r[1]] : grades ? [r[0], r[2]] : [r[0]]);
        say(why);
      });
      i = -1;
      used = [];
      verdict = null;
      const overall = grades && mean(inner.map((r) => r[2]));
      const hidden = query === "each" && outer.find((r, j) => done[j] === "in" && r[2] < overall);
      say(
        hidden
          ? `${hidden[0]}'s ${hidden[2]} is below the overall average, ${overall}, but above the ${hidden[1]} average. So this query keeps it, and the simple one does not.`
          : query === "notin" && hole
          ? "The result is empty, although Di took nothing. One NULL in the list ruins NOT IN. NOT EXISTS does not have this problem."
          : `Done. The inner query ran ${runs === 1 ? "once" : `${runs} times`}, and ${out.length} row${
              out.length === 1 ? "" : "s"
            } came out.`
      );
      return steps;
    },
  };
})());
