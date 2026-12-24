/* A name typed into a form: pasted into the query, or sent beside it. */
const SqlFromPython = (VISUALIZATIONS.SqlFromPython = (() => {
  const TOOK = [
    ["Ana", 85],
    ["Bo", 71],
    ["O'Brien", 90],
    ["Di", 62],
  ];
  const BEFORE = "SELECT student, grade FROM Took WHERE student = '";
  const ATTACK = "x' OR '1'='1";
  const COMPARE = {
    "=": (x, y) => String(x) === String(y),
    "<>": (x, y) => String(x) !== String(y),
    "<": (x, y) => x < y,
    ">": (x, y) => x > y,
    "<=": (x, y) => x <= y,
    ">=": (x, y) => x >= y,
  };

  /** Cuts SQL into words, texts in quotes, numbers and signs. Each piece remembers where it started. */
  const cut = (sql) => {
    const pieces = [];
    const shapes = [
      ["comment", /--.*/y],
      ["text", /'(?:[^']|'')*'/y],
      ["number", /\d+(?:\.\d+)?/y],
      ["word", /[a-z_]\w*/iy],
      ["sign", /<=|>=|<>|[=<>;()]/y],
      ["broken", /'.*|\S/y], // a quote that never ends, or something SQL does not know
    ];
    for (let at = 0; at < sql.length; ) {
      if (/\s/.test(sql[at])) {
        at++;
        continue;
      }
      for (const [kind, shape] of shapes) {
        shape.lastIndex = at;
        const found = shape.exec(sql);
        if (!found) continue;
        pieces.push({ kind, t: found[0], at });
        at += found[0].length;
        break;
      }
    }
    return pieces;
  };

  /** Understands what comes after WHERE. Returns { test, drops }, or null if it is not SQL. */
  const understand = (all) => {
    const pieces = all.filter((p) => p.kind !== "comment");
    let i = 0;
    const is = (word) => pieces[i]?.t.toLowerCase() === word;
    const take = (word) => is(word) && ++i;
    const need = (found) => {
      if (!found) throw new Error("not SQL");
      return found;
    };
    const value = () => {
      const p = need(pieces[i++]);
      if (p.kind === "text") return () => p.t.slice(1, -1).replaceAll("''", "'");
      if (p.kind === "number") return () => +p.t;
      const col = need(p.kind === "word" && ["student", "grade"].indexOf(p.t.toLowerCase()) + 1);
      return (row) => row[col - 1];
    };
    const compare = () => {
      if (take("(")) {
        const inside = either();
        need(take(")"));
        return inside;
      }
      if (take("true")) return () => true;
      if (take("false")) return () => false;
      const x = value();
      const test = need(COMPARE[pieces[i++]?.t]);
      const y = value();
      return (row) => test(x(row), y(row));
    };
    const both = () => {
      let left = compare();
      while (take("and")) {
        const [x, y] = [left, compare()];
        left = (row) => x(row) && y(row);
      }
      return left;
    };
    const either = () => {
      let left = both();
      while (take("or")) {
        const [x, y] = [left, both()];
        left = (row) => x(row) || y(row);
      }
      return left;
    };
    try {
      const test = either();
      let drops = false;
      while (i < pieces.length) {
        need(take(";"));
        if (take("drop")) drops = need(take("table") && take("took") && !drops);
      }
      return { test, drops: !!drops };
    } catch {
      return null;
    }
  };

  const code = (mode) =>
    mode === "paste"
      ? [
          "name = input()",
          'sql = f"""SELECT student, grade FROM Took',
          '          WHERE student = \'{name}\'"""',
          "cur.execute(sql)",
        ]
      : [
          "name = input()",
          'sql = """SELECT student, grade FROM Took',
          '         WHERE student = %s"""',
          "cur.execute(sql, [name])",
        ];

  return {
    colours: {
      b: "Typed by somebody, used as a name",
      error: "Typed by somebody, but read as SQL",
      done: "Rows that come out",
    },
    TOOK,
    codeTitle: "Python",
    pseudocode: ({ mode }) => code(mode),
    fields: [
      { name: "text", label: "What somebody types", type: "text", hint: "Up to 60 characters." },
      {
        name: "mode",
        label: "How the name gets into the query",
        type: "select",
        options: [
          ["paste", "Pasted into the text"],
          ["apart", "Sent apart, with a placeholder"],
        ],
      },
    ],
    presets: [
      { label: "An ordinary name", raw: { text: "Ana", mode: "paste" } },
      { label: "Somebody types SQL", raw: { text: ATTACK, mode: "paste" } },
      { label: "The same, with a placeholder", raw: { text: ATTACK, mode: "apart" } },
      { label: "A name with a quote in it", raw: { text: "O'Brien", mode: "paste" } },
      { label: "The table disappears", raw: { text: "x'; DROP TABLE Took; --", mode: "paste" } },
    ],
    parseInput(raw) {
      const text = String(raw.text ?? "");
      if (text.length > 60) return { ok: false, error: Parse.over(text.length, 60, "characters") };
      const outside = cut(`${BEFORE}${text}'`).filter((p) => p.at >= BEFORE.length && p.kind === "word");
      const strange = outside.find((p) =>
        /^(union|select|insert|update|delete|alter|create|like|in|is|not|null|between|exists|limit|order|group)$/i.test(
          p.t
        )
      );
      if (raw.mode === "paste" && strange)
        return {
          ok: false,
          error: `A real database knows ${strange.t.toUpperCase()}, but this page does not. Try OR, AND, =, <, >, -- or DROP TABLE Took.`,
        };
      return { ok: true, input: { text, mode: raw.mode === "apart" ? "apart" : "paste" } };
    },

    generateSteps({ text, mode }) {
      const isPasted = mode === "paste";
      let query = null; // the pieces of the query, each with who wrote it
      let apart = null; // the text that is sent beside the query
      let keep = null; // for each row, whether it comes out
      let gone = false;
      const { steps, say } = Track(() => ({ text, mode, rows: TOOK, query, apart, keep, gone }));
      const shown = text.trim() ? text : "nothing";
      say(`A page shows the grade of the student you name. Somebody types ${shown} into it.`, {}, 1);

      if (!isPasted) {
        query = [{ t: `${BEFORE.slice(0, -1)}%s` }];
        say(
          "The query has %s where the name belongs. That is a placeholder. The typed text is not put in.",
          {},
          3
        );
        apart = text;
        say(
          "Python sends two things: the query, and the text beside it. The query is read first, so the text can never become SQL.",
          {},
          4
        );
        keep = TOOK.map(([student]) => student === text);
        const found = keep.filter(Boolean).length;
        say(
          `Now compare. Is any student called exactly that? ${
            found ? "Yes, one." : "No, so nothing comes out."
          }`,
          {},
          4
        );
        say("Whatever somebody types, it is only ever a name to look for. This is the safe way.");
        return steps;
      }

      query = [{ t: BEFORE }, { t: text, tone: "b" }, { t: "'" }];
      say(
        "Paste the text between the two quotes. Now it is one long text, and nobody can see who wrote which part.",
        {},
        3
      );

      const whole = `${BEFORE}${text}'`;
      const pieces = cut(whole).filter((p) => p.at >= BEFORE.length - 1);
      const meaning = understand(cut(whole).slice(7)); // after SELECT student, grade FROM Took WHERE
      // The first piece is the name. Anything after it was meant to be part of the name too.
      query = [
        { t: BEFORE.slice(0, -1).trim() },
        ...pieces.map((p, i) => ({ t: p.t, tone: i ? "error" : "b" })),
      ];
      const escaped = pieces.length > 1;
      say(
        !escaped
          ? "The database reads it. Everything typed stayed between the quotes, so it is only a name to look for."
          : meaning
          ? "The database reads it. The typed quote ends the name early, and everything after it is read as SQL."
          : "The database reads it. The typed quote ends the name early, and the rest makes no sense. The query fails.",
        { failed: !meaning },
        4
      );
      if (!meaning) {
        say(
          "An error, although this may have been an honest name. Pasting is not only unsafe, it also breaks."
        );
        return steps;
      }
      keep = TOOK.map((row) => meaning.test(row));
      const found = keep.filter(Boolean).length;
      say(
        found === TOOK.length
          ? "The condition is now true for every row, so everybody's grade comes out."
          : `The condition is true for ${found} of the ${TOOK.length} rows.`,
        {},
        4
      );
      if (meaning.drops) {
        gone = true;
        say("After the semicolon comes a second command: DROP TABLE Took. The whole table is gone.", {}, 4);
      }
      say(
        escaped
          ? "Somebody who only typed a name has changed the question. This is SQL injection. Use a placeholder instead."
          : "It worked, but only because nobody typed a quote. Try O'Brien."
      );
      return steps;
    },
  };
})());
