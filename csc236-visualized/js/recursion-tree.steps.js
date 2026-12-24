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
      if (!/^\d+$/.test(t) || +t < lo || +t > hi)
        throw new Error(`${label} must be a whole number from ${lo} to ${hi}.`);
      return +t;
    };
    try {
      const a = num("a", 1, 16, "a");
      const b = num("b", 2, 10, "b");
      const k = num("k", 0, 3, "k");
      const n = num("n", 2, 4096, "n");
      const L = levelsOf(n, b);
      if (L === null)
        throw new Error(
          `n must be a power of b so that every split is even. For b = ${b}, try ${b ** 2} or ${b ** 3}.`
        );
      return { ok: true, input: { a, b, k, n } };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };

  const compare = (a, b, k) => Math.sign(a - b ** k);

  /** Which part of the tree does most of the work, and so what T(n) is. */
  const conclude = (a, b, k) => {
    const above = b ** k;
    const work = pow("n", k);
    const isConstant = k === 0;
    if (a < above) {
      const theta = `\u0398(${work})`;
      return {
        name: "Root dominates",
        rule: "a < b\u1d4f",
        theta,
        line: 7,
        caption: `${a} < ${above}: the rows shrink so fast that the top one decides. This is the root's case. T(n) is ${theta}.`,
      };
    }
    if (a === above) {
      const theta = isConstant ? "\u0398(log n)" : `\u0398(${work} log n)`;
      return {
        name: "All levels equal",
        rule: "a = b\u1d4f",
        theta,
        line: 8,
        caption: `${a} = ${above}: every row costs the same. There are about log n rows, and each costs ${
          isConstant ? "the same constant" : work
        }. T(n) is ${theta}.`,
      };
    }
    const exponent = Math.log(a) / Math.log(b);
    const rounded = Math.round(exponent);
    const isWhole = Math.abs(exponent - rounded) < 1e-9;
    const shownExponent = isWhole ? String(rounded) : exponent.toFixed(2);
    const small = [...String(b)]
      .map((digit) => "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089"[digit])
      .join("");
    const power = isWhole ? (rounded > 3 ? `n^${rounded}` : pow("n", rounded)) : `n^(log${small} ${a})`;
    const theta = `\u0398(${power})`;
    return {
      name: "Leaves dominate",
      rule: "a > b\u1d4f",
      theta,
      line: 9,
      caption: `${a} > ${above}: the rows grow, so the bottom one decides. It has ${power} leaves. T(n) is ${theta}${
        isWhole ? "" : `, about n^${shownExponent}`
      }.`,
    };
  };

  const generateSteps = ({ a, b, k, n }) => {
    const L = levelsOf(n, b);
    const levels = Array.from({ length: L + 1 }, (_, i) => ({
      i,
      count: a ** i,
      size: n / b ** i,
      each: (n / b ** i) ** k,
      total: a ** i * (n / b ** i) ** k,
    }));
    const steps = [];
    let shown = 0;
    const push = (phase, codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          a,
          b,
          k,
          n,
          levels,
          shown,
          phase,
          sum: levels.slice(0, shown).reduce((t, l) => t + l.total, 0),
          verdict: null,
          ...more,
        },
      });
    const s = (c, w) => `${c.toLocaleString("en")} ${w}${c === 1 ? "" : "s"}`;
    const calls = `${a} problem${a === 1 ? "" : "s"} of size n/${b}`;

    push(
      "start",
      1,
      `T(n) = ${a === 1 ? "" : a}T(n/${b}) + ${pow("n", k)}: a problem of size n makes ${calls}, and costs ${
        k === 0 ? "1" : pow("n", k)
      } itself. Here n = ${n}.`
    );
    const describe = (level) => {
      if (level.i === 0) {
        const work = k < 2 ? s(level.each, "unit") : `${pow(String(n), k)} = ${s(level.each, "unit")}`;
        return `The first problem has size ${n} and costs ${work}. The rest of the work is done by the smaller problems below.`;
      }
      const count = level.count.toLocaleString("en");
      if (level.i === L) {
        const leaves = level.count === 1 ? "is 1 leaf" : `are ${count} leaves`;
        return `The problems now have size 1, so stop splitting. There ${leaves}, costing 1 each: ${s(
          level.total,
          "unit"
        )}.`;
      }
      const each = level.each.toLocaleString("en");
      return `Level ${level.i} has ${s(level.count, "problem")} of size ${
        level.size
      }, each costing ${each}. This row adds up to ${s(level.total, "unit")}.`;
    };
    for (const level of levels) {
      shown++;
      push("expand", level.i === L ? 4 : 3, describe(level));
    }
    const sum = levels.reduce((t, l) => t + l.total, 0);
    push("sum", 5, `Add all the rows together: T(${n}) = ${sum.toLocaleString("en")}.`);

    // Compare one level with the one above it. There are only three cases.
    const above = b ** k;
    const change = {
      [-1]: "That is less than 1, so the rows shrink.",
      0: "That is exactly 1, so every row costs the same.",
      1: "That is more than 1, so the rows grow.",
    }[compare(a, b, k)];
    push(
      "ratio",
      6,
      `Go down one row: ${a === 1 ? "just as many" : `${a} times as many`} problems, ${
        above === 1 ? "at the same cost each" : `each ${above} times cheaper`
      }. So a row costs ${a}/${above} of the one above. ${change}`
    );
    const { line, caption, ...verdict } = conclude(a, b, k);
    push("end", line, caption, { verdict });
    return steps;
  };

  return {
    colours: { active: "Level being expanded", done: "Counted in the total" },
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
      { name: "a", label: "a, number of subproblems", type: "text", numeric: true, hint: "1 to 16" },
      { name: "b", label: "b, how much smaller each is", type: "text", numeric: true, hint: "2 to 10" },
      { name: "k", label: "k, exponent of the extra work", type: "text", numeric: true, hint: "0 to 3" },
      { name: "n", label: "n, problem size", type: "text", numeric: true, hint: "A power of b, up to 4096." },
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
