/* Turn a picture of two things and how they go together into tables. */
const ErDiagram = (VISUALIZATIONS.ErDiagram = (() => {
  // Which rows go with which in the sample data: [row of the left table, row of the right one].
  const KINDS = {
    mm: {
      label: "Many to many",
      links: [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
    },
    om: {
      label: "One to many",
      links: [
        [0, 0],
        [0, 1],
        [1, 2],
      ],
    },
    mo: {
      label: "Many to one",
      links: [
        [0, 0],
        [1, 0],
        [2, 1],
      ],
    },
    oo: {
      label: "One to one",
      links: [
        [0, 0],
        [1, 1],
      ],
    },
  };

  /** Reads "Student: sid, name". The first column is the key. */
  const readBox = (text) => {
    const m = String(text ?? "").match(/^\s*([a-z]\w{0,13})\s*:\s*(.+)$/i);
    const cols = m ? Live.words(m[2]) : [];
    const odd = cols.find((c) => !/^[a-z]\w{0,13}$/i.test(c));
    if (!m || odd !== undefined)
      return {
        error: "Write a name, a colon and its columns, like Student: sid, name.",
      };
    if (cols.length > 6) return { error: Parse.over(cols.length, 6, "columns") };
    if (new Set(cols).size < cols.length) return { error: `Two columns of ${m[1]} have the same name.` };
    return { name: m[1], cols };
  };

  const example = (a, b, verb, extra, kind) => ({ a, b, verb, extra, kind });
  return {
    colours: {
      active: "New in this step",
      b: "Points at a row of another table (foreign key)",
      error: "Two values in one box: not allowed",
    },
    KINDS,
    fields: [
      {
        name: "a",
        label: "Left box",
        type: "text",
        hint: "A name, a colon, and its columns. The first is the key.",
      },
      { name: "b", label: "Right box", type: "text" },
      { name: "verb", label: "Diamond", type: "text", hint: "How the two go together, in one word." },
      { name: "extra", label: "Column on the diamond", type: "text", hint: "Can be left empty." },
      {
        name: "kind",
        label: "How many",
        type: "select",
        options: Object.entries(KINDS).map(([k, kind]) => [k, kind.label]),
      },
    ],
    presets: [
      {
        label: "Students take courses",
        raw: example("Student: sid, name", "Course: code, title", "Took", "grade", "mm"),
      },
      {
        label: "An owner has pets",
        raw: example("Owner: phone, name", "Pet: tag, kind", "Has", "since", "om"),
      },
      {
        label: "Books and one publisher",
        raw: example("Book: isbn, title", "Publisher: pid, city", "From", "", "mo"),
      },
      {
        label: "A country and its capital",
        raw: example("Country: code, name", "City: cid, name", "Capital", "", "oo"),
      },
    ],
    parseInput(raw) {
      const a = readBox(raw.a);
      const b = readBox(raw.b);
      const error = a.error || b.error;
      if (error) return { ok: false, error };
      const [verb, extra] = [raw.verb, raw.extra].map((t) => String(t ?? "").trim());
      if (!/^[a-z]\w{0,13}$/i.test(verb))
        return { ok: false, error: "The diamond needs one word, like Took." };
      if (extra && !/^[a-z]\w{0,13}$/i.test(extra))
        return { ok: false, error: "The column on the diamond should be one word, or empty." };
      if (new Set([a.name, b.name, verb].map((n) => n.toLowerCase())).size < 3)
        return { ok: false, error: "The two boxes and the diamond need three different names." };
      return KINDS[raw.kind]
        ? { ok: true, input: { a, b, verb, extra, kind: raw.kind } }
        : { ok: false, error: "Pick how many go with how many." };
    },

    generateSteps({ a, b, verb, extra, kind }) {
      const { links } = KINDS[kind];
      const letters =
        a.name[0].toUpperCase() === b.name[0].toUpperCase() ? ["A", "B"] : [a.name[0], b.name[0]];
      const id = (side, row) => letters[side].toUpperCase() + (row + 1);
      /** One of the two boxes as a table: made-up keys, and dots for everything else. */
      const tableOf = (box, side) => ({
        name: box.name,
        cols: box.cols.map((t, i) => ({ t, isKey: i === 0 })),
        rows: [...new Set(links.map((link) => link[side]))].map((row) =>
          box.cols.map((_, i) => ({ t: i ? "\u2026" : id(side, row) }))
        ),
      });
      const tables = [];
      let fresh = null; // the box, diamond or table this step is about
      const { steps, say } = Track(() => ({ a, b, verb, extra, kind, tables, fresh }));

      say(
        "A box is a kind of thing. A diamond says how two things go together. How do you store this in tables?"
      );
      fresh = a.name;
      tables.push(tableOf(a, 0));
      say(
        `Every box becomes a table, with a row for each ${a.name}. The key, ${a.cols[0]}, tells the rows apart.`
      );
      fresh = b.name;
      tables.push(tableOf(b, 1));
      say(`${b.name} becomes a table in the same way. Its key is ${b.cols[0]}.`);

      fresh = verb;
      const [left, right] = [kind[0] === "m", kind[1] === "m"]; // whether many of that side can go with one of the other
      const few = (many, name) => (many ? `many ${name} rows` : `only one ${name} row`);
      say(
        `Now ${verb}. One ${a.name} goes with ${few(right, b.name)}, and one ${b.name} with ${few(
          left,
          a.name
        )}.`
      );

      /** Puts the key of the other box into a table. Returns the new cells. */
      const point = (side) => {
        const other = side ? a : b;
        const table = tables[side];
        const taken = table.cols.some((c) => c.t === other.cols[0]);
        table.cols.push({ t: taken ? `${other.name}_${other.cols[0]}` : other.cols[0], to: other.name });
        table.rows.forEach((row, i) => {
          const found = links.filter((link) => link[side] === i).map((link) => id(1 - side, link[1 - side]));
          row.push({ t: found.join(", "), tone: found.length > 1 ? "error" : "b" });
        });
        return table.cols.at(-1).t;
      };
      const undo = (side) => {
        tables[side].cols.pop();
        tables[side].rows.forEach((row) => row.pop());
      };

      if (left || right) {
        const wrong = right ? 0 : 1; // a side whose rows would need several values
        fresh = tables[wrong].name;
        const col = point(wrong);
        say(
          `First idea: write ${col} into ${tables[wrong].name}. But ${id(
            wrong,
            0
          )} needs two values in one box, and a table allows only one.${
            left && right ? ` ${tables[1].name} has the same problem.` : ""
          }`,
          { failed: true }
        );
        undo(wrong);
      }

      let home;
      if (left && right) {
        const [ka, kb] = [a.cols[0], b.cols[0]];
        const same = ka === kb;
        home = {
          name: verb,
          cols: [
            { t: same ? `${a.name}_${ka}` : ka, to: a.name, isKey: true },
            { t: same ? `${b.name}_${kb}` : kb, to: b.name, isKey: true },
          ],
          rows: links.map((link) => link.map((row, side) => ({ t: id(side, row), tone: "b" }))),
        };
        tables.push(home);
        fresh = verb;
        say(
          `So ${verb} gets a table of its own, with one row for each pair. Both columns together are the key.`,
          {
            linked: true,
          }
        );
      } else {
        const side = left ? 0 : 1; // the "many" side needs only one value in each row
        home = tables[side];
        fresh = home.name;
        const col = point(side);
        say(
          left || right
            ? `Turn it around: write ${col} into ${home.name}. Every ${home.name} needs only one, so it fits. This is a foreign key.`
            : `Each needs only one of the other, so either table could hold the link. Write ${col} into ${home.name}, and mark it UNIQUE so that none is used twice.`,
          { linked: true }
        );
      }
      if (extra) {
        home.cols.push({ t: home.cols.some((c) => c.t === extra) ? `${verb}_${extra}` : extra });
        home.rows.forEach((row) => row.push({ t: "\u2026" }));
        say(
          `${extra} says something about the pair, not about one side alone. So it goes where the pair is stored: in ${home.name}.`
        );
      }
      fresh = null;
      say(
        `Done, with ${tables.length} tables. Each fact is written once. To rename ${id(
          0,
          0
        )}, you change a single row.`
      );
      return steps;
    },
  };
})());
