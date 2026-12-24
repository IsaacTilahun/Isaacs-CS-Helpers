/* Edit distance and 0/1 knapsack, cell by cell, with traceback. No DOM. */
const DynamicProgramming = (VISUALIZATIONS.DynamicProgramming = (() => {
  const parseInput = (raw) => {
    if (raw.problem === "edit") {
      const from = String(raw.from ?? "")
        .trim()
        .toLowerCase();
      const to = String(raw.to ?? "")
        .trim()
        .toLowerCase();
      for (const w of [from, to]) {
        if (!/^[a-z]*$/.test(w))
          return { ok: false, error: `"${w.slice(0, 30)}" has something other than letters in it.` };
        if (w.length > 30)
          return { ok: false, error: `"${w.slice(0, 12)}\u2026" has ${w.length} letters. The limit is 30.` };
      }
      if (!from && !to) return { ok: false, error: "At least one of the words needs a letter in it." };
      return { ok: true, input: { problem: "edit", from, to } };
    }
    if (raw.problem !== "knapsack") return { ok: false, error: "Pick a problem." };
    const lines = String(raw.items ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one item, for example: 3 5" };
    if (lines.length > 20) return { ok: false, error: Parse.over(lines.length, 20, "items") };
    const items = [];
    for (const l of lines) {
      const m = l.match(/^(\d+)[\s,]+(\d+)$/);
      if (!m) return { ok: false, error: `"${l}" should be a weight and a value, like: 3 5` };
      const [weight, value] = [+m[1], +m[2]];
      if (weight < 1 || weight > 999)
        return { ok: false, error: `An item weighs ${weight}. Weights go from 1 to 999.` };
      if (value < 1 || value > 999)
        return { ok: false, error: `An item is worth ${value}. Values go from 1 to 999.` };
      items.push({ weight, value });
    }
    const capacity = Number(raw.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 40)
      return { ok: false, error: "The capacity must be a whole number from 1 to 40." };
    return { ok: true, input: { problem: "knapsack", items, capacity } };
  };

  const recorder = (problem, rows, cols, extra) => {
    const table = rows.map(() => cols.map(() => null));
    const steps = [];
    const push = (phase, codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          problem,
          rows,
          cols,
          phase,
          table: table.map((r) => r.slice()),
          cur: null,
          options: [],
          path: [],
          solution: [],
          ...extra,
          ...JSON.parse(JSON.stringify(more)),
        },
      });
    return { table, steps, push };
  };

  const editSteps = ({ from, to }) => {
    const rows = ["\u2205", ...from];
    const cols = ["\u2205", ...to];
    const { table, steps, push } = recorder("edit", rows, cols, { from, to });
    const say = (w, k) => (k ? `"${w.slice(0, k)}"` : "the empty word");

    push(
      "start",
      undefined,
      `Turn ${say(from, from.length)} into ${say(
        to,
        to.length
      )} with as few edits as possible. Rows are prefixes of the first word, columns are prefixes of the second.`
    );
    for (let i = 0; i < rows.length; i++) table[i][0] = i;
    for (let j = 0; j < cols.length; j++) table[0][j] = j;
    push(
      "base",
      1,
      "Getting to or from the empty word is easy: delete every letter, or insert every letter. That fills the first row and column."
    );

    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < cols.length; j++) {
        const same = from[i - 1] === to[j - 1];
        const options = [
          {
            at: [i - 1, j - 1],
            name: same ? `keep ${from[i - 1]}` : `replace ${from[i - 1]} with ${to[j - 1]}`,
            base: table[i - 1][j - 1],
            add: same ? 0 : 1,
          },
          { at: [i - 1, j], name: `delete ${from[i - 1]}`, base: table[i - 1][j], add: 1 },
          { at: [i, j - 1], name: `insert ${to[j - 1]}`, base: table[i][j - 1], add: 1 },
        ].map((o) => ({ ...o, total: o.base + o.add }));
        const best = options.reduce((b, o) => (o.total < b.total ? o : b));
        best.chosen = true;
        table[i][j] = best.total;
        push(
          "fill",
          same ? 3 : 4,
          `${say(from, i)} to ${say(to, j)}: ${
            same ? "the last letters match" : "the last letters differ"
          }, and the cheapest choice is to ${best.name}, for a total of ${best.total}.`,
          { cur: [i, j], options }
        );
      }

    let i = from.length;
    let j = to.length;
    const path = [[i, j]];
    const solution = [];
    push(
      "trace",
      6,
      `The answer is ${table[i][j]}. To see which edits those are, walk back from the last cell.`,
      { cur: [i, j], path, solution }
    );
    while (i || j) {
      const cur = [i, j]; // the cell being explained, before the move
      const same = i && j && from[i - 1] === to[j - 1];
      let text;
      if (i && j && table[i][j] === table[i - 1][j - 1] + (same ? 0 : 1)) {
        i--;
        j--;
        solution.unshift({ kind: same ? "keep" : "replace", from: from[i], to: to[j] });
        text = same
          ? `The letters match, so keep "${from[i]}" and move diagonally.`
          : `This value came from the diagonal plus one: replace "${from[i]}" with "${to[j]}".`;
      } else if (i && table[i][j] === table[i - 1][j] + 1) {
        i--;
        solution.unshift({ kind: "delete", from: from[i], to: "" });
        text = `This value came from above plus one: delete "${from[i]}".`;
      } else {
        j--;
        solution.unshift({ kind: "insert", from: "", to: to[j] });
        text = `This value came from the left plus one: insert "${to[j]}".`;
      }
      path.push([i, j]);
      push("trace", 6, text, { cur, path, solution });
    }
    const n = table[from.length][to.length];
    push(
      "end",
      undefined,
      `Done. ${
        n === 0
          ? "The words are identical, so no edits are needed."
          : `${n} edit${n === 1 ? " turns" : "s turn"} ${say(from, from.length)} into ${say(to, to.length)}.`
      }`,
      { path, solution }
    );
    return steps;
  };

  const knapsackSteps = ({ items, capacity }) => {
    const rows = ["none", ...items.map((it, i) => `item ${i + 1}`)];
    const cols = Array.from({ length: capacity + 1 }, (_, c) => String(c));
    const { table, steps, push } = recorder("knapsack", rows, cols, { items, capacity });

    push(
      "start",
      undefined,
      `Pack a bag that holds ${capacity} with the most valuable set of items. Each row allows one more item, each column allows one more unit of weight.`
    );
    for (const c of cols) table[0][+c] = 0;
    for (let i = 0; i < rows.length; i++) table[i][0] = 0;
    push("base", 1, "With no items, or no room, the most value you can carry is 0.");

    items.forEach(({ weight, value }, idx) => {
      const i = idx + 1;
      for (let c = 1; c <= capacity; c++) {
        const skip = {
          at: [i - 1, c],
          name: `skip item ${i}`,
          base: table[i - 1][c],
          add: 0,
          total: table[i - 1][c],
        };
        const options = [skip];
        let line = 3;
        let caption;
        if (weight > c) {
          skip.chosen = true;
          caption = `Item ${i} weighs ${weight}, which does not fit in ${c}, so copy the ${skip.total} from the row above.`;
        } else {
          const take = {
            at: [i - 1, c - weight],
            name: `pack item ${i}`,
            base: table[i - 1][c - weight],
            add: value,
            total: table[i - 1][c - weight] + value,
          };
          options.push(take);
          const win = take.total > skip.total ? take : skip;
          win.chosen = true;
          line = 5;
          caption =
            win === take
              ? `Room ${c}: packing item ${i} gives ${value} plus the best for the ${c - weight} left over, ${
                  take.base
                }. That is ${take.total}, better than ${skip.total}.`
              : `Room ${c}: packing item ${i} gives ${take.total}, ${
                  take.total === skip.total ? "no better than" : "worse than"
                } the ${skip.total} without it, so skip it.`;
        }
        table[i][c] = options.find((o) => o.chosen).total;
        push("fill", line, caption, { cur: [i, c], options });
      }
    });

    let c = capacity;
    const path = [[items.length, c]];
    const solution = [];
    push(
      "trace",
      6,
      `The best value is ${table[items.length][c]}. Walk back up to find which items make it.`,
      { cur: [items.length, c], path, solution }
    );
    for (let i = items.length; i > 0; i--) {
      const cur = [i, c]; // the cell being explained, before the move
      let text;
      if (table[i][c] !== table[i - 1][c]) {
        solution.unshift(i);
        text = `The value changed from ${table[i - 1][c]} to ${
          table[i][c]
        } in this row, so item ${i} is packed. That leaves ${c - items[i - 1].weight} of room.`;
        c -= items[i - 1].weight;
      } else text = `The value is the same without item ${i}, so it is not packed.`;
      path.push([i - 1, c]);
      push("trace", 6, text, { cur, path, solution });
    }
    // Greedy, for comparison: the best value per unit of weight first.
    let room = capacity;
    let greedy = 0;
    const first = items.reduce((b, it) => (it.value / it.weight > b.value / b.weight ? it : b));
    for (const it of [...items].sort((a, b) => b.value / b.weight - a.value / a.weight))
      if (it.weight <= room) {
        room -= it.weight;
        greedy += it.value;
      }
    const most = table[items.length][capacity];
    push(
      "end",
      undefined,
      `Done. ${
        solution.length
          ? `Pack item${solution.length > 1 ? "s" : ""} ${Draw.some(solution)} for a value of ${most}.${
              greedy < most && first.weight <= capacity
                ? ` Greedy starts with item ${
                    items.indexOf(first) + 1
                  }, the best value per weight, and ends with only ${greedy}.`
                : ""
            }`
          : "Nothing fits, so the bag stays empty."
      }`,
      { path, solution }
    );
    return steps;
  };

  const blank = { from: "paper", to: "pepper", items: "2 3\n3 5\n4 6", capacity: "8" };
  return {
    colours: { active: "Being computed, and the choice it uses", done: "On the path to the solution" },
    pseudocode: ({ problem }) =>
      problem === "edit"
        ? [
            "D[i][0] = i,  D[0][j] = j",
            "for each i, then each j:",
            "  a[i] = b[j]: D[i-1][j-1] is free",
            "  D[i][j] = min(D[i-1][j-1] + 0 or 1, D[i-1][j] + 1, D[i][j-1] + 1)",
            "answer = D[m][n]",
            "trace back from D[m][n]",
          ]
        : [
            "K[0][c] = 0,  K[i][0] = 0",
            "for each item i, then each room c:",
            "  too heavy: K[i][c] = K[i-1][c]",
            "  otherwise the larger of:",
            "    K[i-1][c],  value + K[i-1][c - weight]",
            "trace back from K[n][C]",
          ],
    fields: [
      {
        name: "problem",
        label: "Problem",
        type: "select",
        options: [
          ["edit", "Edit distance"],
          ["knapsack", "0/1 knapsack"],
        ],
      },
      { name: "from", label: "From", type: "text", when: ["problem", "edit"] },
      {
        name: "to",
        label: "To",
        type: "text",
        when: ["problem", "edit"],
        hint: "One of the words may be empty.",
      },
      {
        name: "items",
        label: "Items",
        type: "lines",
        when: ["problem", "knapsack"],
        rows: 4,
        hint: "One per line: weight, then value.",
      },
      {
        name: "capacity",
        label: "Capacity",
        type: "text",
        when: ["problem", "knapsack"],
        numeric: true,
        hint: "From 1 to 40.",
      },
    ],
    presets: [
      { label: "Edit distance", raw: { ...blank, problem: "edit", from: "cat", to: "cart" } },
      { label: "Shifted by one letter", raw: { ...blank, problem: "edit", from: "stone", to: "tones" } },
      { label: "From nothing", raw: { ...blank, problem: "edit", from: "", to: "graph" } },
      {
        label: "Knapsack",
        raw: { ...blank, problem: "knapsack", items: "2 3\n3 5\n4 6\n1 2", capacity: "7" },
      },
      {
        label: "Knapsack where greedy fails",
        raw: { ...blank, problem: "knapsack", items: "6 13\n5 9\n5 9", capacity: "10" },
      },
    ],
    parseInput,
    generateSteps: (input) => (input.problem === "edit" ? editSteps(input) : knapsackSteps(input)),
  };
})());
