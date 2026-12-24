/* Attribute closure and BCNF decomposition. No DOM in this file. */
const Bcnf = (VISUALIZATIONS.Bcnf = (() => {
  const set = (s) => [...new Set(s)].sort().join("");
  const has = (big, small) => [...small].every((c) => big.includes(c));
  const both = (a, b) => [...a].filter((c) => b.includes(c)).join("");
  const minus = (a, b) => [...a].filter((c) => !b.includes(c)).join("");
  const arrow = (f) => `${f.from} \u2192 ${f.to}`;

  const closure = (x, fds) => {
    let got = set(x);
    for (let grew = true; grew; ) {
      grew = false;
      for (const f of fds) if (has(got, f.from) && !has(got, f.to)) (got = set(got + f.to)), (grew = true);
    }
    return got;
  };

  const parseInput = (raw) => {
    const attrs = String(raw.attrs ?? "")
      .toUpperCase()
      .replace(/[\s,]/g, "");
    if (!/^[A-Z]+$/.test(attrs))
      return { ok: false, error: "Write the attributes as letters, for example ABCDE." };
    if (set(attrs).length !== attrs.length)
      return { ok: false, error: `${attrs} repeats a letter. Each attribute should appear once.` };
    if (attrs.length < 2) return { ok: false, error: "Use at least 2 attributes." };
    if (attrs.length > 10) return { ok: false, error: Parse.over(attrs.length, 10, "attributes") };
    const parts = String(raw.fds ?? "")
      .toUpperCase()
      .split(/[\n;,]+/)
      .map((p) => p.replace(/\s/g, ""))
      .filter(Boolean);
    if (parts.length > 40) return { ok: false, error: Parse.over(parts.length, 40, "dependencies") };
    const fds = [];
    for (const p of parts) {
      const m = p.match(/^([A-Z]+)(?:->|\u2192)([A-Z]+)$/);
      if (!m) return { ok: false, error: `"${p}" should look like AB -> C.` };
      const stray = [...(m[1] + m[2])].find((c) => !attrs.includes(c));
      if (stray) return { ok: false, error: `${p} uses ${stray}, which is not in the relation.` };
      fds.push({ from: set(m[1]), to: set(m[2]) });
    }
    const start = String(raw.start ?? "")
      .toUpperCase()
      .replace(/[\s,]/g, "");
    if (!start || !has(attrs, start))
      return { ok: false, error: `The closure needs a starting set made of letters from ${attrs}.` };
    return { ok: true, input: { attrs: set(attrs), fds, start: set(start) } };
  };

  const subsets = (r) => {
    const out = [];
    for (let m = 1; m < 1 << r.length; m++) out.push([...r].filter((_, i) => m & (1 << i)).join(""));
    return out.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  };

  /** The first X in r that determines something new in r without determining all of it. */
  const violation = (r, fds) => {
    const bad = (x) => {
      const inside = both(closure(x, fds), r);
      return inside !== x && inside !== r;
    };
    const given = fds.find((f) => has(r, f.from) && bad(f.from));
    if (given) return { x: given.from, fd: given };
    const x = subsets(r).find(bad);
    return x ? { x, fd: null } : null;
  };

  /** Dependencies that can no longer be checked inside a single relation. */
  const lost = (relations, fds) =>
    fds.filter((f) => {
      let z = f.from;
      for (let grew = true; grew; ) {
        grew = false;
        for (const r of relations) {
          const more = both(closure(both(z, r), fds), r);
          if (!has(z, more)) (z = set(z + more)), (grew = true);
        }
      }
      return !has(z, f.to);
    });

  const generateSteps = ({ attrs, fds, start }) => {
    const steps = [];
    const relations = [{ id: 0, attrs, parent: null, status: "waiting", via: "" }];
    let shown = null;
    const push = (codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          phase: "closure",
          attrs,
          fds,
          relations: relations.map((r) => ({ ...r })),
          closure: shown && { ...shown },
          fd: null,
          added: "",
          current: null,
          ...more,
        },
      });

    // The first example is told as a story about students.
    const story = attrs === "ABCDE" && fds.map(arrow).join() === "A \u2192 BC,C \u2192 D";
    push(
      undefined,
      story
        ? `Say A = student number, B = name, C = postal code, D = city and E = course. If you know ${start}, what else can you work out?`
        : `The table has columns ${attrs}${
            fds.length ? ` and ${fds.length} rule${fds.length === 1 ? "" : "s"}` : " and no rules"
          }. First question: if you know ${start}, what else can you work out?`
    );
    let got = start;
    shown = { of: start, set: got };
    push(1, `You know ${start}, so write that down first.`, { added: got });
    const used = new Set();
    for (;;) {
      const i = fds.findIndex((f, k) => !used.has(k) && has(got, f.from) && !has(got, f.to));
      if (i < 0) break;
      used.add(i);
      const add = minus(fds[i].to, got);
      got = set(got + add);
      shown = { of: start, set: got };
      push(
        3,
        `You know ${fds[i].from}, and the rule ${arrow(fds[i])} says that gives you ${add} too. Add ${add}.`,
        {
          fd: i,
          added: add,
        }
      );
    }
    push(
      4,
      got === attrs
        ? `Nothing more can be added. ${start} tells you every column, so ${start} is a superkey.`
        : `Nothing more can be added. ${start} tells you ${got}, but not ${minus(
            attrs,
            got
          )}, so ${start} is not a superkey.`
    );

    const queue = [relations[0]];
    while (queue.length) {
      const r = queue.shift();
      const look = { phase: "decompose", current: r.id };
      const v = r.attrs.length > 2 ? violation(r.attrs, fds) : null;
      if (!v) {
        r.status = "bcnf";
        shown = null;
        push(
          6,
          r.attrs.length <= 2
            ? `${r.attrs} has only ${
                r.attrs.length === 1 ? "one column" : "two columns"
              }. A table that small is always in BCNF.`
            : `In ${r.attrs}, no set of columns tells you only part of the rest. No fact is repeated, so it is in BCNF.`,
          look
        );
        continue;
      }
      r.status = "violates";
      const all = closure(v.x, fds);
      const inside = both(all, r.attrs);
      shown = { of: v.x, set: all };
      push(
        7,
        `Trouble in ${r.attrs}: ${v.fd ? "" : "put the rules together, and "}${v.x} tells you ${minus(
          inside,
          v.x
        )}, but not ${minus(r.attrs, inside)}. ${
          story && r.id === 0
            ? "So a student in five courses has their name and city written five times."
            : `So every row with the same ${v.x} repeats the same ${minus(inside, v.x)}.`
        }`,
        { ...look, fd: v.fd ? fds.indexOf(v.fd) : null }
      );
      const one = {
        id: relations.length,
        attrs: inside,
        parent: r.id,
        status: "waiting",
        via: `${v.x}\u207a`,
      };
      const two = {
        id: relations.length + 1,
        attrs: set(v.x + minus(r.attrs, inside)),
        parent: r.id,
        status: "waiting",
        via: "rest",
      };
      r.status = "split";
      relations.push(one, two);
      queue.push(one, two);
      push(
        8,
        `Split it in two: ${one.attrs}, with ${v.x} and all it tells you, and ${two.attrs}, with ${v.x} and the rest. Both keep ${v.x}, so you can join them again.`,
        { ...look, added: v.x }
      );
    }
    shown = null;
    const final = relations.filter((r) => r.status === "bcnf").map((r) => r.attrs);
    const gone = lost(final, fds);
    push(
      undefined,
      `${
        final.length === 1
          ? `${final[0]} was already in BCNF, so there is nothing to split`
          : `Every piece is in BCNF: ${Draw.some(final, 5)}`
      }. ${
        gone.length
          ? `The price: ${Draw.and(gone.map(arrow))} can no longer be checked inside one table.`
          : "Every rule can still be checked inside one table."
      }`,
      { phase: "end", lost: gone.map((f) => fds.indexOf(f)) }
    );
    return steps;
  };

  return {
    colours: {
      active: "Being used or checked",
      done: "In the closure, or in BCNF",
      error: "Violates BCNF, or a dependency that was lost",
    },
    pseudocode: [
      "closure = X",
      "while some U \u2192 V has U in closure:",
      "  add V to closure",
      "X is a superkey if closure = all of R",
      "to decompose R:",
      "  if no X in R breaks BCNF: keep R",
      "  else take X \u2192 Y where X is no superkey",
      "    split into X\u207a and X with the rest",
      "    decompose both pieces",
    ],
    fields: [
      { name: "attrs", label: "Attributes", type: "text", hint: "Letters, like ABCDE. Up to 10." },
      { name: "fds", label: "Dependencies", type: "lines", rows: 4, hint: "One per line, like AB -> C." },
      { name: "start", label: "Find the closure of", type: "text" },
    ],
    presets: [
      { label: "Two splits", raw: { attrs: "ABCDE", fds: "A -> BC\nC -> D", start: "A" } },
      { label: "A dependency is lost", raw: { attrs: "ABC", fds: "AB -> C\nC -> B", start: "AB" } },
      { label: "Hidden violation", raw: { attrs: "ABCDE", fds: "A -> B\nBC -> D", start: "AC" } },
      { label: "Already in BCNF", raw: { attrs: "ABCD", fds: "A -> BCD\nBC -> A", start: "BC" } },
    ],
    parseInput,
    generateSteps,
    closure,
    subsets,
    lost,
  };
})());
