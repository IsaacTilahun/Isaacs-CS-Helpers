/* Deleting an author, when books point at authors and reviews point at books. */
const ForeignKeys = (VISUALIZATIONS.ForeignKeys = (() => {
  const RULES = { restrict: "RESTRICT", cascade: "CASCADE", null: "SET NULL" };
  const DATA = {
    author: [
      [1, "Okafor"],
      [2, "Lind"],
      [3, "Moreau"],
    ],
    book: [
      [10, "Tides", 1],
      [11, "Salt", 1],
      [12, "Glass", 2],
    ],
    review: [
      [100, 5, 10],
      [101, 3, 12],
    ],
  };
  return {
    colours: {
      active: "Being deleted, or pointing at it",
      done: "Deleted or updated by the rule",
      error: "The delete is refused",
    },
    DATA,
    RULES,
    fields: [
      {
        name: "del",
        label: "Delete author",
        type: "select",
        options: DATA.author.map(([id, n]) => [String(id), `${id}, ${n}`]),
      },
      { name: "book", label: "book.author_id, ON DELETE", type: "select", options: Object.entries(RULES) },
      { name: "review", label: "review.book_id, ON DELETE", type: "select", options: Object.entries(RULES) },
    ],
    presets: [
      { label: "Refused", raw: { del: "1", book: "restrict", review: "cascade" } },
      { label: "Cascade", raw: { del: "1", book: "cascade", review: "cascade" } },
      { label: "Set to NULL", raw: { del: "1", book: "null", review: "cascade" } },
      { label: "Blocked further down", raw: { del: "1", book: "cascade", review: "restrict" } },
      { label: "Nothing points here", raw: { del: "3", book: "restrict", review: "restrict" } },
    ],
    parseInput: (raw) =>
      raw.db && !raw.db.author.some((a) => a[0] === +raw.del)
        ? { ok: false, error: `Author ${raw.del} is already deleted. Press Undo or pick an example.` }
        : RULES[raw.book] && RULES[raw.review] && /^[123]$/.test(raw.del)
        ? { ok: true, input: { del: +raw.del, book: raw.book, review: raw.review, db: raw.db || DATA } }
        : { ok: false, error: "Pick an author and two rules." },
    generateSteps({ del, book, review, db: before = DATA }) {
      const db = structuredClone(before);
      const rule = { book, review };
      const marks = {}; // "table:id" -> tone
      let undone = false;
      let blockers = ""; // the rows that a RESTRICT protects
      const { steps, say } = Track(() => ({ db, marks, rule, undone }));
      const name = db.author.find((a) => a[0] === del)[1];
      const list = (ids) =>
        ids.length < 2 ? ids.join("") : `${ids.slice(0, -1).join(", ")} and ${ids.at(-1)}`;
      say(`Books point at authors, and reviews point at books. Delete author ${del}, ${name}.`);
      marks["author:" + del] = "active";
      const child = { author: "book", book: "review" };
      const remove = (table, ids) => {
        const kid = child[table];
        const hits = kid ? db[kid].filter((r) => ids.includes(r[2])).map((r) => r[0]) : [];
        if (kid && hits.length) {
          for (const h of hits) marks[`${kid}:${h}`] = "active";
          const many = hits.length > 1;
          const who = `${kid}${many ? "s" : ""} ${list(hits)}`;
          say(
            `${who[0].toUpperCase() + who.slice(1)} point${
              many ? "" : "s"
            } there. The rule on ${kid} is ON DELETE ${RULES[rule[kid]]}.`
          );
          if (rule[kid] === "restrict") {
            for (const h of hits) marks[`${kid}:${h}`] = "error";
            blockers = `${who} pointing at a ${table} that is gone`;
            return false;
          }
          if (rule[kid] === "null") {
            for (const r of db[kid])
              if (hits.includes(r[0])) {
                r[2] = null;
                marks[`${kid}:${r[0]}`] = "done";
              }
            say(
              `Keep the ${kid}${many ? "s" : ""}, but change ${many ? "their" : "its"} ${table}_id to NULL.`
            );
          } else if (!remove(kid, hits)) return false;
        } else say(kid ? `No ${kid} points there.` : `Nothing points at a ${table}.`);
        for (const i of ids) marks[`${table}:${i}`] = "done";
        say(`Now it is safe to delete ${table}${ids.length > 1 ? "s" : ""} ${list(ids)}.`);
        db[table] = db[table].filter((r) => !ids.includes(r[0]));
        return true;
      };
      const ok = remove("author", [del]);
      if (!ok) {
        Object.assign(db, structuredClone(before));
        undone = true;
      } else for (const k in marks) if (marks[k] !== "done") delete marks[k];
      say(
        ok
          ? "Done. Every foreign key still points at a row that exists, or is NULL."
          : `Deleting ${name} would leave ${blockers}. RESTRICT says refuse, so nothing changes.`
      );
      return steps;
    },
  };
})());
