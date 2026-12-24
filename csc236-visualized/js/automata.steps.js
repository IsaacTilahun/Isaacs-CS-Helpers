/* Runs a string through a DFA or NFA by tracking the set of active states. */
const Automata = (VISUALIZATIONS.Automata = (() => {
  const EPS = "\u03b5";
  /* The machine people start from when they build their own: an even number of a's. */
  const OWN = { arrows: "even a odd\nodd a even\neven b even\nodd b odd", accept: "even" };
  /* edges are [from, to, symbols, bend]. Positions are for a 480 by 250 view. */
  const MACHINES = {
    thirds: {
      name: "DFA: binary number divisible by 3",
      accepts: "binary numbers divisible by 3",
      kind: "DFA",
      alphabet: "01",
      start: "r0",
      accept: ["r0"],
      states: { r0: [90, 130], r1: [240, 130], r2: [390, 130] },
      edges: [
        ["r0", "r0", "0"],
        ["r0", "r1", "1", 24],
        ["r1", "r0", "1", 24],
        ["r1", "r2", "0", 24],
        ["r2", "r1", "0", 24],
        ["r2", "r2", "1"],
      ],
    },
    endsAb: {
      name: "DFA: ends in ab",
      accepts: "every word that ends in ab",
      kind: "DFA",
      alphabet: "ab",
      start: "q0",
      accept: ["q2"],
      states: { q0: [90, 130], q1: [240, 130], q2: [390, 130] },
      edges: [
        ["q0", "q0", "b"],
        ["q0", "q1", "a", 0],
        ["q1", "q1", "a"],
        ["q1", "q2", "b", 24],
        ["q2", "q1", "a", 24],
        ["q2", "q0", "b", -140],
      ],
    },
    thirdLast: {
      name: "NFA: third letter from the end is a",
      accepts: "every word whose third letter from the end is a",
      kind: "NFA",
      alphabet: "ab",
      start: "p0",
      accept: ["p3"],
      states: { p0: [80, 130], p1: [190, 130], p2: [300, 130], p3: [410, 130] },
      edges: [
        ["p0", "p0", "ab"],
        ["p0", "p1", "a", 0],
        ["p1", "p2", "ab", 0],
        ["p2", "p3", "ab", 0],
      ],
    },
    union: {
      name: `NFA with ${EPS}: a*b* or (ab)*`,
      accepts: "a's followed by b's, and also ab repeated",
      kind: "NFA",
      alphabet: "ab",
      start: "s",
      accept: ["m", "n", "x"],
      states: { s: [90, 130], m: [230, 72], n: [390, 72], x: [230, 196], y: [390, 196] },
      edges: [
        ["s", "m", EPS, 0],
        ["s", "x", EPS, 0],
        ["m", "m", "a"],
        ["m", "n", EPS, 0],
        ["n", "n", "b"],
        ["x", "y", "a", 20],
        ["y", "x", "b", 20],
      ],
    },
  };

  /** Puts the states of a typed machine in a row, or in a circle if there are more than three. */
  const layOut = (names) =>
    Object.fromEntries(
      names.map((q, i) => {
        if (names.length <= 3) return [q, [90 + i * 150, 130]];
        const turn = Math.PI + (i * 2 * Math.PI) / names.length;
        return [q, [260 + Math.cos(turn) * 170, 190 + Math.sin(turn) * 110]];
      })
    );

  /** Builds a machine from lines like "A a B": from A, reading a, go to B. */
  const buildOwn = (raw) => {
    const lines = String(raw.arrows ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { error: "Write at least one arrow, like A a B." };
    if (lines.length > 40) return { error: Parse.over(lines.length, 40, "arrows") };
    const arrows = [];
    for (const line of lines) {
      const m = line.match(/^(\w{1,4})\s+(\S+)\s+(\w{1,4})$/);
      const symbol = m && (/^(eps|epsilon|-)$/i.test(m[2]) ? EPS : m[2]);
      if (!m || symbol.length > 1)
        return {
          error: `"${line.slice(0, 20)}": write an arrow like A a B. For an ${EPS} arrow, write A eps B.`,
        };
      arrows.push([m[1], m[3], symbol]);
    }
    const names = [...new Set(arrows.flatMap(([from, to]) => [from, to]))];
    if (names.length > 8) return { error: Parse.over(names.length, 8, "states") };
    const accept = String(raw.accept ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    const odd = accept.find((q) => !names.includes(q));
    if (odd)
      return { error: `No arrow touches a state called "${odd.slice(0, 10)}", so it cannot be accepting.` };

    const alphabet = [...new Set(arrows.map((a) => a[2]))].filter((c) => c !== EPS).join("");
    const edges = []; // arrows between the same two states share one line
    for (const [from, to, symbol] of arrows) {
      const same = edges.find((e) => e[0] === from && e[1] === to && (e[2] === EPS) === (symbol === EPS));
      if (!same) edges.push([from, to, symbol]);
      else if (!same[2].includes(symbol)) same[2] += symbol;
    }
    for (const e of edges)
      if (
        edges.some((f) => f !== e && ((f[0] === e[1] && f[1] === e[0]) || (f[0] === e[0] && f[1] === e[1])))
      )
        e[3] = e[2] === EPS ? 52 : 24;
    const isSure = names.every((q) =>
      [...alphabet].every((c) => edges.filter((e) => e[0] === q && e[2].includes(c)).length === 1)
    );
    const kind = isSure && !edges.some((e) => e[2] === EPS) ? "DFA" : "NFA";
    return {
      name: `Your own ${kind}`,
      kind,
      alphabet,
      start: names[0],
      accept,
      states: layOut(names),
      edges,
    };
  };
  const machineFor = (raw) => (raw.machine === "own" ? buildOwn(raw) : MACHINES[raw.machine]);

  const parseInput = (raw) => {
    const m = machineFor(raw);
    if (!m) return { ok: false, error: "Pick a machine." };
    if (m.error) return { ok: false, error: m.error };
    const text = String(raw.text ?? "").trim();
    const bad = [...text].find((c) => !m.alphabet.includes(c));
    if (bad)
      return {
        ok: false,
        error: `This machine reads only ${
          [...m.alphabet].join(" and ") || "the empty string"
        }, so "${bad}" is not allowed.`,
      };
    if (text.length > 200) return { ok: false, error: Parse.over(text.length, 200, "symbols") };
    return { ok: true, input: { machine: m, text } };
  };

  const names = (set) => (set.length ? `{${set.join(", ")}}` : "no states");
  const list = (items) =>
    items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

  const generateSteps = ({ machine: m, text }) => {
    const sort = (set) => Object.keys(m.states).filter((q) => set.has(q));
    const steps = [];
    let active = [];
    let pos = 0;
    const push = (phase, codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          machine: m,
          text,
          phase,
          active: active.slice(),
          pos,
          used: [],
          fresh: [],
          verdict: null,
          ...more,
        },
      });

    const spread = (from) => {
      const set = new Set(from);
      const used = [];
      const todo = from.slice();
      while (todo.length) {
        const q = todo.shift();
        m.edges.forEach(([u, v, syms], i) => {
          if (u !== q || syms !== EPS) return;
          used.push(i);
          if (!set.has(v)) set.add(v), todo.push(v);
        });
      }
      return { set: sort(set), used };
    };

    active = [m.start];
    const brief = text.length > 24 ? `${text.slice(0, 20)}\u2026 (${text.length} symbols)` : text;
    push(
      "start",
      1,
      `${m.accepts ? `This machine accepts ${m.accepts}. ` : ""}Begin in the start state, ${m.start}. ${
        text ? `The input is ${brief}.` : "The input is the empty string, so there is nothing to read."
      }`
    );
    const closeOver = () => {
      const { set, used } = spread(active);
      const fresh = set.filter((q) => !active.includes(q));
      if (!fresh.length) return;
      active = set;
      push(
        "epsilon",
        2,
        `The ${EPS} arrows can be followed without reading anything, so ${list(fresh)} ${
          fresh.length > 1 ? "are" : "is"
        } active too.`,
        { used, fresh }
      );
    };
    closeOver();

    for (const c of text) {
      const before = active;
      const next = new Set();
      const used = [];
      m.edges.forEach(([u, v, syms], i) => {
        if (syms !== EPS && syms.includes(c) && before.includes(u)) next.add(v), used.push(i);
      });
      active = sort(next);
      pos++;
      const stuck = before.filter(
        (q) => !m.edges.some(([u, , syms]) => u === q && syms !== EPS && syms.includes(c))
      );
      let say;
      if (m.kind === "DFA")
        say =
          before[0] === active[0]
            ? `Read ${c}. The arrow from ${before[0]} loops back, so the state stays the same.`
            : `Read ${c}. The only matching arrow goes from ${before[0]} to ${active[0]}.`;
      else if (!active.length)
        say = `Read ${c}. No active state has an arrow for ${c}, so every possibility dies out.`;
      else
        say = `Read ${c}. Follow every matching arrow from ${names(before)} to reach ${names(active)}.${
          stuck.length
            ? ` ${list(stuck)} had no arrow for ${c}, so ${
                stuck.length > 1 ? "those possibilities end" : "that possibility ends"
              }.`
            : ""
        }`;
      push("read", 4, say, { used, fresh: active.slice() });
      if (!active.length) break;
      closeOver();
    }

    const good = active.filter((q) => m.accept.includes(q));
    const verdict = good.length ? "accept" : "reject";
    const shown = text ? brief : `the empty string`;
    push(
      "end",
      5,
      good.length
        ? `The input is finished and ${list(good)} ${
            good.length > 1 ? "are" : "is"
          } accepting, so the machine accepts ${shown}.`
        : active.length
        ? `The input is finished and ${
            m.kind === "DFA" ? `${active[0]} is not accepting` : `none of ${names(active)} is accepting`
          }, so the machine rejects ${shown}.`
        : `With no active states, the rest of the input cannot help. The machine rejects ${shown}.`,
      { verdict }
    );
    return steps;
  };

  return {
    colours: { active: "Active state, or arrow just followed", done: "Accepted", error: "Rejected" },
    pseudocode: [
      "active = {start state}",
      "add states reachable by \u03b5 arrows",
      "for each symbol c in the input:",
      "  active = all states reached on c, plus \u03b5",
      "accept if any active state is accepting",
    ],
    fields: [
      {
        name: "machine",
        label: "Machine",
        type: "select",
        options: [...Object.entries(MACHINES).map(([k, m]) => [k, m.name]), ["own", "Your own machine"]],
      },
      {
        name: "arrows",
        label: "Arrows",
        type: "lines",
        rows: 6,
        hint: `One per line. A a B means: from A, reading a, go to B. Write eps for ${EPS}. The first state is the start.`,
        when: ["machine", "own"],
      },
      { name: "accept", label: "Accepting states", type: "text", when: ["machine", "own"] },
      {
        name: "text",
        label: "Input string",
        type: "text",
        hint: "Only letters the machine knows. May be empty.",
      },
    ],
    presets: [
      { label: "DFA: ends in ab", raw: { machine: "endsAb", text: "aab", ...OWN } },
      { label: "NFA: third letter from the end is a", raw: { machine: "thirdLast", text: "babb", ...OWN } },
      { label: "The same NFA says no", raw: { machine: "thirdLast", text: "babba", ...OWN } },
      { label: "NFA with \u03b5: a*b* or (ab)*", raw: { machine: "union", text: "abab", ...OWN } },
      { label: "Every possibility dies", raw: { machine: "union", text: "abba", ...OWN } },
      { label: "DFA: divisible by 3", raw: { machine: "thirds", text: "10101", ...OWN } },
      { label: "Empty string", raw: { machine: "union", text: "", ...OWN } },
      { label: "Your own machine", raw: { machine: "own", text: "abba", ...OWN } },
    ],
    parseInput,
    generateSteps,
    MACHINES,
    machineFor,
    EPS,
  };
})());
