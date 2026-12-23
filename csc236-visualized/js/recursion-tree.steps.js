/* T(n) = a T(n/b) + n^k, expanded one level at a time. No DOM. */
const RecursionTree = (VISUALIZATIONS.RecursionTree = (() => {
  const SUP = { 0: "\u2070", 1: "\u00b9", 2: "\u00b2", 3: "\u00b3" };
  const pow = (x, k) => (k === 0 ? "1" : k === 1 ? x : x + SUP[k]);
  const levelsOf = (n, b) => {
    let L = 0;
    while (n > 1 && n % b === 0) (n /= b), L++;
    return n === 1 ? L : null;
  };

  const parseInput = (raw) => {
    const num = (name, lo, hi, label) => {
      const t = String(raw[name] ?? "").trim();
      if (!/^\d+$/.test(t) || +t < lo || +t > hi) throw new Error(`${label} must be a whole number from ${lo} to ${hi}.`);
      return +t;
    };
    try {
      const a = num("a", 1, 9, "a"), b = num("b", 2, 4, "b"), k = num("k", 0, 3, "k"), n = num("n", 2, 256, "n");
      const L = levelsOf(n, b);
      if (L === null) throw new Error(`n must be a power of b so that every split is even. For b = ${b}, try ${b ** 2} or ${b ** 3}.`);
      if (L > 6) throw new Error(`That gives ${L + 1} levels, which is too tall to draw. Use n up to ${b ** 6}.`);
      return { ok: true, input: { a, b, k, n } };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };

  const compare = (a, b, k) => Math.sign(a - b ** k);

  const generateSteps = ({ a, b, k, n }) => {
    const L = levelsOf(n, b);
    const levels = Array.from({ length: L + 1 }, (_, i) => ({ i, count: a ** i, size: n / b ** i, each: (n / b ** i) ** k, total: a ** i * (n / b ** i) ** k }));
    const steps = [];
    let shown = 0;
    const push = (phase, codeLine, caption, more = {}) => steps.push({ caption, codeLine, state: { a, b, k, n, levels, shown, phase, sum: levels.slice(0, shown).reduce((t, l) => t + l.total, 0), verdict: null, ...more } });
    const s = (c, w) => `${c.toLocaleString("en")} ${w}${c === 1 ? "" : "s"}`;
    const calls = `${a} problem${a === 1 ? "" : "s"} of size n/${b}`;

    push("start", 1, `T(n) = ${a === 1 ? "" : a}T(n/${b}) + ${pow("n", k)}: solve ${calls}, and spend ${k === 0 ? "constant time" : pow("n", k)} splitting and combining. Here n = ${n}.`);
    for (const l of levels) {
      shown++;
      const leaf = l.i === L;
      push(
        "expand", leaf ? 4 : 3,
        l.i === 0
          ? `The first call has size ${n} and does ${k === 0 ? "1 unit" : `${n}${k > 1 ? SUP[k] : ""} = ${s(l.each, "unit")}`} of work itself. The rest is left to its subproblems.`
          : leaf
            ? `The problems now have size 1, so the recursion stops. There ${l.count === 1 ? "is" : "are"} ${l.count.toLocaleString("en")} ${l.count === 1 ? "leaf" : "leaves"}, costing 1 each: ${s(l.total, "unit")}.`
            : `Level ${l.i} has ${s(l.count, "problem")} of size ${l.size}, each costing ${l.each.toLocaleString("en")}. The level adds up to ${s(l.total, "unit")}.`
      );
    }
    const sum = levels.reduce((t, l) => t + l.total, 0);
    push("sum", 5, `Add the levels together: T(${n}) = ${sum.toLocaleString("en")}.`);

    const c = compare(a, b, k), bk = b ** k;
    push(
      "ratio", 6,
      `Each level costs a/b\u1d4f = ${a}/${bk} times the one above, because there are ${a} times as many problems and each costs ${bk} time${bk === 1 ? "" : "s"} less. ${c < 0 ? "That is less than 1, so the levels shrink." : c > 0 ? "That is more than 1, so the levels grow." : "That is exactly 1, so every level costs the same."}`
    );
    const e = Math.log(a) / Math.log(b), whole = Math.abs(e - Math.round(e)) < 1e-9;
    const nk = pow("n", k);
    const verdict =
      c < 0 ? { name: "Root dominates", rule: "a < b\u1d4f", theta: `\u0398(${nk})` }
      : c === 0 ? { name: "All levels equal", rule: "a = b\u1d4f", theta: k === 0 ? "\u0398(log n)" : `\u0398(${nk} log n)` }
      : { name: "Leaves dominate", rule: "a > b\u1d4f", theta: whole ? `\u0398(n${Math.round(e) === 1 ? "" : "^" + Math.round(e)})` : `\u0398(n^${e.toFixed(2)})` };
    push(
      "end", c < 0 ? 7 : c === 0 ? 8 : 9,
      c < 0 ? `${a} < ${bk}: the root's work outweighs everything below it combined, up to a constant. T(n) is ${verdict.theta}.`
      : c === 0 ? `${a} = ${bk}: there are log n levels (plus one) and each costs ${nk === "1" ? "the same constant" : nk}. T(n) is ${verdict.theta}.`
      : `${a} > ${bk}: the leaves dominate, and there are n to the power log base ${b} of ${a}, ${whole ? `which is ${Math.round(e)}` : `about ${e.toFixed(2)}`}. T(n) is ${verdict.theta}.`,
      { verdict }
    );
    return steps;
  };

  return {
    id: "recursion-tree",
    legend: { active: "Level being expanded", done: "Counted in the total" },
    pseudocode: [
      "T(n) = a T(n/b) + n\u1d4f,  T(1) = 1",
      "level i:",
      "  a\u2071 problems, each costing (n/b\u2071)\u1d4f",
      "  stop when the size reaches 1",
      "T(n) = sum of all levels",
      "compare a with b\u1d4f:",
      "  a < b\u1d4f:  \u0398(n\u1d4f)",
      "  a = b\u1d4f:  \u0398(n\u1d4f log n)",
      "  a > b\u1d4f:  \u0398(n^(log_b a))",
    ],
    fields: [
      { name: "a", label: "a, number of subproblems", type: "text", numeric: true, hint: "1 to 9" },
      { name: "b", label: "b, how much smaller each is", type: "text", numeric: true, hint: "2 to 4" },
      { name: "k", label: "k, exponent of the extra work", type: "text", numeric: true, hint: "0 to 3" },
      { name: "n", label: "n, problem size", type: "text", numeric: true, hint: "A power of b, up to 256." },
    ],
    presets: [
      { label: "Even levels", raw: { a: "2", b: "2", k: "1", n: "16" } },
      { label: "Leaves dominate", raw: { a: "3", b: "2", k: "1", n: "16" } },
      { label: "Root dominates", raw: { a: "2", b: "2", k: "2", n: "16" } },
      { label: "One subproblem", raw: { a: "1", b: "2", k: "0", n: "32" } },
    ],
    parseInput,
    generateSteps,
    compare,
  };
})());
