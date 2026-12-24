/* Nested-loop join of two small tables. No DOM in this file. */
const Joins = (VISUALIZATIONS.Joins = (() => {
  const TYPES = {
    inner: "Inner join",
    left: "Left outer join",
    right: "Right outer join",
    full: "Full outer join",
  };

  const parseRows = (text, what, keyFirst) => {
    const lines = String(text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 30) return { error: `The ${what} table has ${lines.length} rows. The limit is 30.` };
    const rows = [];
    for (const l of lines) {
      const m = keyFirst ? l.match(/^(\S+)\s+(.+)$/) : l.match(/^(.+)\s+(\S+)$/);
      const key = m && (keyFirst ? m[1] : m[2]);
      const label = m && (keyFirst ? m[2] : m[1]).trim();
      if (!m || !/^(\d{1,3}|null)$/i.test(key))
        return {
          error: `"${l}" in the ${what} table should be ${
            keyFirst ? "a key and a name, like: 2 Okafor" : "a title and a key, like: Tides 2"
          }. A key is a number up to 999 or NULL.`,
        };
      if (label.length > 30)
        return { error: `"${label.slice(0, 30)}…" is too long. Use 30 characters or fewer.` };
      rows.push({ key: /null/i.test(key) ? null : Number(key), label });
    }
    return { rows };
  };

  const parseInput = (raw) => {
    if (!TYPES[raw.type]) return { ok: false, error: "Pick a type of join." };
    const left = parseRows(raw.left, "book", false);
    if (left.error) return { ok: false, error: left.error };
    const right = parseRows(raw.right, "author", true);
    if (right.error) return { ok: false, error: right.error };
    return { ok: true, input: { type: raw.type, left: left.rows, right: right.rows } };
  };

  const show = (k) => (k === null ? "NULL" : String(k));

  const generateSteps = ({ type, left, right }) => {
    const steps = [];
    const out = [];
    const matchedLeft = left.map(() => false);
    const matchedRight = right.map(() => false);
    const keepLeft = type === "left" || type === "full";
    const keepRight = type === "right" || type === "full";
    const push = (codeLine, caption, { i = null, j = null, verdict = null } = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          type,
          left,
          right,
          i,
          j,
          verdict,
          out: out.slice(),
          matchedLeft: matchedLeft.slice(),
          matchedRight: matchedRight.slice(),
          fresh: null,
        },
      });
    const emit = (l, r) =>
      out.push({
        title: l ? l.label : null,
        lkey: l ? l.key : null,
        rkey: r ? r.key : null,
        name: r ? r.label : null,
        padded: !l || !r,
      });
    const markFresh = () => (steps[steps.length - 1].state.fresh = out.length - 1);

    push(
      undefined,
      `${TYPES[type]} of book and author on author_id. ${left.length} by ${right.length} rows means ${
        left.length * right.length
      } comparisons.`
    );
    left.forEach((l, i) => {
      right.forEach((r, j) => {
        const unknown = l.key === null || r.key === null;
        if (!unknown && l.key === r.key) {
          matchedLeft[i] = matchedRight[j] = true;
          emit(l, r);
          push(4, `${l.key} = ${r.key} is true, so ${l.label} and ${r.label} become one row of the result.`, {
            i,
            j,
            verdict: "match",
          });
          markFresh();
        } else if (unknown)
          push(
            3,
            `${show(l.key)} = ${show(r.key)} is unknown, not true${
              l.key === r.key ? ", even though both are NULL" : ""
            }. No row.`,
            { i, j, verdict: "unknown" }
          );
        else push(3, `${l.key} = ${r.key} is false, so this pair is skipped.`, { i, j, verdict: "no" });
      });
      if (!matchedLeft[i]) {
        if (keepLeft) {
          emit(l, null);
          push(
            6,
            `${l.label} matched nothing. ${TYPES[type]}s keep every book, so it goes in with NULLs for the author.`,
            { i, verdict: "pad" }
          );
          markFresh();
        } else
          push(
            5,
            `${l.label} matched nothing. ${type === "inner" ? "An inner join" : "A right join"} drops it.`,
            { i, verdict: "drop" }
          );
      }
    });
    right.forEach((r, j) => {
      if (matchedRight[j]) return;
      if (keepRight) {
        emit(null, r);
        push(
          8,
          `${r.label} never matched a book. ${TYPES[type]}s keep every author, so it goes in with NULLs for the book.`,
          { j, verdict: "pad" }
        );
        markFresh();
      } else
        push(
          7,
          `${r.label} never matched a book, and ${
            type === "inner" ? "an inner join" : "a left join"
          } drops unmatched authors.`,
          { j, verdict: "drop" }
        );
    });
    const matched = out.filter((r) => !r.padded).length;
    push(
      undefined,
      `Done: ${out.length} row${out.length === 1 ? "" : "s"}, of which ${matched} came from matches and ${
        out.length - matched
      } ${out.length - matched === 1 ? "was" : "were"} filled in with NULLs.`
    );
    return steps;
  };

  const books = "Tides 1\nGlass Harbour 3\nSalt 1\nUnsigned NULL\nNorthbound 7";
  const authors = "1 Okafor\n2 Lindqvist\n3 Moreau\nNULL Anonymous";
  const preset = (label, type, left = "Tides 1\nSalt 3\nUnsigned NULL", right = "1 Okafor\n2 Lindqvist") => ({
    label,
    raw: { type, left, right },
  });
  return {
    colours: { active: "Being compared", done: "Matched", error: "No match" },
    pseudocode: ({ type }) => [
      "for each book b:",
      "  for each author a:",
      "    is b.author_id = a.author_id true?",
      "      add (b, a) to the result",
      "  if b matched nothing:",
      type === "left" || type === "full" ? "    add (b, NULLs)" : "    drop b",
      "for each author a that matched nothing:",
      type === "right" || type === "full" ? "  add (NULLs, a)" : "  drop a",
    ],
    fields: [
      { name: "type", label: "Join", type: "select", options: Object.entries(TYPES) },
      {
        name: "left",
        label: "book: title, author_id",
        type: "lines",
        rows: 5,
        hint: "One row per line. The last word is the author_id: a number or NULL.",
      },
      {
        name: "right",
        label: "author: author_id, name",
        type: "lines",
        rows: 5,
        hint: "One row per line. The first word is the author_id.",
      },
    ],
    presets: [
      preset("Inner", "inner"),
      preset("Left outer", "left"),
      preset("Right outer", "right"),
      preset("Full outer, with NULL keys", "full", books, authors),
      preset("Duplicate keys", "left", "Tides 1\nSalt 1\nEmber 4", "1 Okafor\n1 Okafor Jr\n2 Lindqvist"),
    ],
    parseInput,
    generateSteps,
    TYPES,
  };
})());
