/* Karnaugh maps: list every possible group, then choose the fewest. */
const KMap = (VISUALIZATIONS.KMap = (() => {
  const GRAY = [0, 1, 3, 2];
  const bits = (x) => {
    let c = 0;
    for (; x; x &= x - 1) c++;
    return c;
  };
  /* A group is {value, free}: free bits change inside it, the rest match value. */
  const inside = (g, x) => (x & ~g.free) === g.value;
  const primes = (ones, n) => {
    const all = [];
    for (let free = 0; free < 1 << n; free++)
      for (let value = 0; value < 1 << n; value++) {
        if (value & free) continue;
        const cells = [...Array(1 << n).keys()].filter((x) => (x & ~free) === value);
        if (cells.every((x) => ones.includes(x))) all.push({ value, free, cells });
      }
    return all
      .filter(
        (g) =>
          !all.some(
            (h) => h !== g && h.cells.length > g.cells.length && g.cells.every((x) => h.cells.includes(x))
          )
      )
      .sort((a, b) => b.cells.length - a.cells.length || a.cells[0] - b.cells[0]);
  };
  const cover = (ones, ps) => {
    let best = null;
    const cost = (gs) => gs.length * 100 - gs.reduce((t, g) => t + bits(g.free), 0);
    const go = (left, picked) => {
      if (best && picked.length > best.length) return;
      if (!left.length) {
        if (!best || cost(picked) < cost(best)) best = picked;
        return;
      }
      for (const g of ps.filter((p) => inside(p, left[0])))
        go(
          left.filter((x) => !inside(g, x)),
          [...picked, g]
        );
    };
    go(ones, []);
    return best.sort((a, b) => b.cells.length - a.cells.length);
  };
  const names = (n) => "ABCD".slice(0, n);
  const term = (g, n) =>
    [...names(n)]
      .map((v, i) => {
        const b = 1 << (n - 1 - i);
        return g.free & b ? "" : v + (g.value & b ? "" : "\u2032");
      })
      .join("") || "1";
  /**
   * Fills in the truth table of a typed formula, such as A'B + C or (A + B)C.
   * Returns { n, ones }, or { error }.
   */
  const fromFormula = (text) => {
    const t = String(text ?? "")
      .toUpperCase()
      .replace(/[\u2032\u2019]/g, "'")
      .replace(/[\s*.\u00b7]/g, "");
    const example = "Write it like A'B + C. A dash after a letter means not.";
    if (!t) return { error: `Type a formula first. ${example}` };
    if (t.length > 200) return { error: Parse.over(t.length, 200, "characters") };
    const odd = [...t].find((c) => !"ABCD'+()".includes(c));
    if (odd) return { error: `I cannot read "${odd}". ${example}` };
    const n = t.includes("D") ? 4 : 3;
    let at = 0;
    // sum = product + product..., product = factors side by side, factor = letter or (sum), then dashes
    const sum = (row) => {
      let value = product(row);
      while (t[at] === "+") {
        at++;
        value = product(row) || value;
      }
      return value;
    };
    const product = (row) => {
      let value = factor(row);
      while (at < t.length && /[A-D(]/.test(t[at])) value = factor(row) && value;
      return value;
    };
    const factor = (row) => {
      const c = t[at++];
      let value;
      if (c === "(") {
        value = sum(row);
        if (t[at++] !== ")") throw new Error("bracket");
      } else if (/[A-D]/.test(c ?? "")) value = ((row >> (n - 1 - names(n).indexOf(c))) & 1) === 1;
      else throw new Error("letter");
      for (; t[at] === "'"; at++) value = !value;
      return value;
    };
    try {
      const ones = [...Array(1 << n).keys()].filter((row) => {
        at = 0;
        const value = sum(row);
        if (at < t.length) throw new Error("left over");
        return value;
      });
      return ones.length
        ? { n, ones }
        : { error: "That formula is always 0, so there is nothing to circle." };
    } catch {
      return { error: `I cannot read that formula. ${example}` };
    }
  };
  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  return {
    colours: { active: "The group being circled", done: "Already covered" },
    GRAY,
    primes,
    fromFormula,
    fields: [
      {
        name: "n",
        label: "Variables",
        type: "select",
        options: [
          ["3", "3: A, B, C"],
          ["4", "4: A, B, C, D"],
        ],
      },
      {
        name: "ones",
        label: "Rows of the truth table that are 1",
        type: "text",
        hint: "Numbers, reading A B C D as binary. For example, A = 1 and the rest 0 is 8.",
      },
    ],
    presets: [
      { label: "Three variables", raw: { n: "3", ones: "1 3 5 6 7" } },
      { label: "Four variables", raw: { n: "4", ones: "0 1 4 5 7 13 15" } },
      { label: "The four corners", raw: { n: "4", ones: "0 2 8 10 5" } },
      { label: "Nothing groups", raw: { n: "3", ones: "1 2 4 7" } },
    ],
    parseInput(raw) {
      const n = Number(raw.n);
      const a = Parse.numbers(raw.ones, { name: "rows", min: 1, max: 1 << n, hi: (1 << n) - 1 });
      return a.error
        ? { ok: false, error: a.error }
        : { ok: true, input: { n, ones: [...new Set(a.value)].sort((x, y) => x - y) } };
    },
    generateSteps({ n, ones }) {
      const groups = [];
      let now = null;
      const { steps, say } = Track(() => ({ n, ones, groups, now }));
      const literals = ones.length * n;
      say(
        `Put the ${ones.length} ones in the map. Written out one by one, the formula would need ${literals} letters.`
      );
      /** One remark per example about what looks odd in a group. */
      const told = new Set();
      const extra = (g) => {
        const before = groups.slice(0, -1).flatMap((other) => other.cells);
        const remark =
          KMap.blocks(g.cells, n).length > 1
            ? " The edges wrap around, so these cells touch."
            : g.cells.some((cell) => before.includes(cell))
            ? " Using a 1 twice is fine, and a bigger group means a shorter term."
            : "";
        if (told.has(remark)) return "";
        told.add(remark);
        return remark;
      };
      const chosen = cover(ones, primes(ones, n));
      for (const g of chosen) {
        now = { ...g, term: term(g, n) };
        const free = [...names(n)].filter((_, i) => g.free & (1 << (n - 1 - i)));
        groups.push(now);
        say(
          g.cells.length === 1
            ? `This 1 has no neighbour, so it stands alone: ${now.term}.`
            : free.length === n
            ? "Every cell is 1, so the answer is just 1."
            : `Circle ${g.cells.length} neighbours. ${list(free)} ${
                free.length > 1 ? "change, so they drop" : "changes, so it drops"
              } out. What stays the same is the term: ${now.term}.${extra(g)}`
        );
      }
      now = null;
      const letters = groups.reduce((t, g) => t + g.term.replace(/[^A-D]/g, "").length, 0);
      say(
        `Every 1 is covered. F = ${groups.map((g) => g.term).join(" + ")}, with ${letters} letter${
          letters === 1 ? "" : "s"
        } instead of ${literals}.`
      );
      return steps;
    },
  };
})());
