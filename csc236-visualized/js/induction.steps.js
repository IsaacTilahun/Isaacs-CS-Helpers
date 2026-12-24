/* Tiling a board with one square missing, all boards of a size at once. */
const Induction = (VISUALIZATIONS.Induction = (() => ({
  colours: { active: "Placed just now", done: "Placed earlier", error: "Cannot be covered" },
  fields: [
    {
      name: "n",
      label: "n, for a 2\u207f by 2\u207f board",
      type: "select",
      options: [
        ["1", "1, a 2 by 2 board"],
        ["2", "2, a 4 by 4 board"],
        ["3", "3, an 8 by 8 board"],
      ],
    },
    {
      name: "row",
      label: "Row of the missing square",
      type: "text",
      numeric: true,
      hint: "Counted from 1 at the top.",
    },
    {
      name: "col",
      label: "Column of the missing square",
      type: "text",
      numeric: true,
      hint: "Counted from 1 at the left.",
    },
    {
      name: "base",
      label: "Base case",
      type: "select",
      options: [
        ["yes", "Include it"],
        ["no", "Leave it out"],
      ],
    },
  ],
  presets: [
    { label: "2 by 2", raw: { n: "1", row: "1", col: "2", base: "yes" } },
    { label: "4 by 4", raw: { n: "2", row: "2", col: "3", base: "yes" } },
    { label: "8 by 8", raw: { n: "3", row: "3", col: "6", base: "yes" } },
    { label: "Missing a corner", raw: { n: "3", row: "1", col: "1", base: "yes" } },
    { label: "No base case", raw: { n: "3", row: "3", col: "6", base: "no" } },
  ],
  parseInput(raw) {
    const n = +raw.n;
    const size = 2 ** n;
    const row = Parse.whole(raw.row, { name: "The row", lo: 1, hi: size });
    const col = Parse.whole(raw.col, { name: "The column", lo: 1, hi: size });
    const error = row.error || col.error;
    return error
      ? { ok: false, error }
      : { ok: true, input: { n, row: row.value - 1, col: col.value - 1, base: raw.base !== "no" } };
  },
  generateSteps({ n, row, col, base }) {
    const size = 2 ** n;
    const tile = Array.from({ length: size }, () => Array(size).fill(0));
    let count = 0;
    let fresh = [];
    let box = size;
    let k = n;
    const { steps, say } = Track(() => ({ size, tile, hole: [row, col], fresh, box, count, k }));
    // Boards still to cover: top left corner and the square that is missing or already covered.
    let boards = [{ r: 0, c: 0, hr: row, hc: col }];
    say(
      `Cover every square except the missing one with L-shaped pieces. This board is ${size} by ${size}, so n = ${n}.`
    );
    while (k > 1) {
      const half = box / 2;
      const next = [];
      box = half;
      const many = boards.length > 1;
      say(
        `Step: cut ${many ? "every board" : "the board"} into four quarters. ${
          many ? "In each board, only" : "Only"
        } one quarter has a square missing.`
      );
      fresh = [];
      for (const b of boards) {
        count++;
        fresh.push(count);
        for (const i of [0, 1])
          for (const j of [0, 1]) {
            const r = b.r + i * half;
            const c = b.c + j * half;
            if (b.hr >= r && b.hr < r + half && b.hc >= c && b.hc < c + half)
              next.push({ r, c, hr: b.hr, hc: b.hc });
            else {
              const hr = b.r + half - 1 + i;
              const hc = b.c + half - 1 + j;
              tile[hr][hc] = count;
              next.push({ r, c, hr, hc });
            }
          }
      }
      boards = next;
      k--;
      say(
        `Put one piece in the middle${many ? " of each" : ""}, touching the other three. Now all ${
          boards.length
        } quarters have one square taken: the same problem with n = ${k}.`
      );
      fresh = [];
    }
    if (base) {
      fresh = [];
      for (const b of boards) {
        count++;
        fresh.push(count);
        for (const i of [0, 1])
          for (const j of [0, 1]) if (b.r + i !== b.hr || b.c + j !== b.hc) tile[b.r + i][b.c + j] = count;
      }
      say(
        `Base case, n = 1: a 2 by 2 board with one square taken is exactly one piece.${
          boards.length > 1 ? ` That finishes all ${boards.length} of them.` : ""
        }`
      );
      fresh = [];
      box = size;
      k = n;
      say(
        n > 1
          ? `Covered, with ${count} pieces. The base case did n = 1, and the step carried it up to n = ${n}. It never stops working.`
          : "Covered. This case needed no step at all."
      );
    } else
      say(
        `Nothing says how to cover a 2 by 2 board, so ${
          boards.length * 3
        } squares stay empty. The step was fine, but it had nothing to stand on.`,
        { stuck: true }
      );
    return steps;
  },
}))());
