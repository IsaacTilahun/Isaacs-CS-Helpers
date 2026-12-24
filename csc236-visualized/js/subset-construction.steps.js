/* Build a DFA whose states are sets of NFA states. */
const SubsetConstruction = (VISUALIZATIONS.SubsetConstruction = (() => {
  const EPS = "\u03b5";
  // place: where each DFA state goes in its picture. bends: curved arrows, "from>to".
  const NFAS = {
    ends: {
      label: "Ends in ab",
      alphabet: "ab",
      start: "0",
      accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [
        ["0", "0", "ab"],
        ["0", "1", "a"],
        ["1", "2", "b"],
      ],
      place: { 0: [80, 74], "01": [250, 74], "02": [420, 74] },
      bends: { "01>02": -34, "02>01": -34, "02>0": -110 },
    },
    second: {
      label: "Second from the end is a",
      alphabet: "ab",
      start: "0",
      accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [
        ["0", "0", "ab"],
        ["0", "1", "a"],
        ["1", "2", "ab"],
      ],
      place: { 0: [80, 74], "01": [260, 74], "02": [80, 230], "012": [260, 230] },
      bends: { "01>02": 34, "02>01": 34 },
    },
    dead: {
      label: "Starts with ab",
      alphabet: "ab",
      start: "0",
      accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [
        ["0", "1", "a"],
        ["1", "2", "b"],
        ["2", "2", "ab"],
      ],
      place: { 0: [80, 74], 1: [250, 74], 2: [420, 74], "": [250, 230] },
      bends: {},
    },
    eps: {
      label: "With an \u03b5 move",
      alphabet: "ab",
      start: "0",
      accept: ["1"],
      states: { 0: [70, 74], 1: [200, 74] },
      edges: [
        ["0", "0", "a"],
        ["0", "1", EPS],
        ["1", "1", "b"],
      ],
      place: { "01": [80, 74], 1: [250, 74], "": [420, 74] },
      bends: {},
    },
  };
  /* Your own NFA on states 0, 1, 2 and so on: arrows like "0>1:a", the accepting
     states, and how many states there are. */
  const MOST = 6;
  const own = (arrows, accept, count = 3) => {
    const by = {};
    const names = Array.from({ length: +count }, (_, i) => String(i));
    for (const x of String(arrows ?? "")
      .split(/\s+/)
      .filter(Boolean)) {
      const m = x.match(/^(\d)>(\d):([ab])$/);
      if (!m || !names.includes(m[1]) || !names.includes(m[2])) return null;
      (by[m[1] + m[2]] ??= new Set()).add(m[3]);
    }
    const small = names.length === 3;
    const mid = Math.max(84, 24 * names.length + 30);
    const m = {
      label: "Your own",
      alphabet: "ab",
      start: "0",
      accept: [...String(accept ?? "")],
      states: Object.fromEntries(
        names.map((q, i) => [q, [70 + Math.min(140, 380 / (names.length - 1)) * i, mid]])
      ),
      edges: Object.entries(by).map(([uv, l]) => [uv[0], uv[1], [...l].sort().join("")]),
      place: {},
      bends: {},
      curve: Object.keys(by).filter(([u, v]) => u !== v && (by[v + u] || Math.abs(u - v) > 1)),
    };
    // Around an ellipse no arrow has to cross a state. With three states every set keeps a fixed place.
    const sets = small ? ["0", "01", "012", "02", "2", "12", "1", ""] : explore(m).found;
    const c = sets.length;
    const rx = Math.max(190, c * 19);
    const ry = Math.max(140, c * 11);
    sets.forEach(
      (k, i) =>
        (m.place[k] = [
          rx + 60 - rx * Math.cos((2 * Math.PI * i) / c),
          ry + 32 - ry * Math.sin((2 * Math.PI * i) / c),
        ])
    );
    for (const u of sets) for (const v of sets) if (u !== v) m.bends[`${u}>${v}`] = 30;
    return m;
  };
  const closure = (m, set) => {
    const out = new Set(set);
    const todo = [...set];
    while (todo.length) {
      const u = todo.pop();
      for (const [a, b, l] of m.edges)
        if (a === u && l === EPS && !out.has(b)) {
          out.add(b);
          todo.push(b);
        }
    }
    return [...out].sort();
  };
  /* Every set the DFA needs, in the order it is found. */
  const step = (m, now, c) =>
    closure(
      m,
      [...new Set(m.edges.filter(([u, , l]) => now.includes(u) && l.includes(c)).map((e) => e[1]))].sort()
    ).join("");
  const explore = (m) => {
    const found = [closure(m, [m.start]).join("")];
    for (let i = 0; i < found.length; i++)
      for (const c of m.alphabet) {
        const t = step(m, found[i], c);
        if (!found.includes(t)) found.push(t);
      }
    return { found };
  };
  const show = (set) => (set.length ? `{${[...set].join(", ")}}` : "\u2205");
  return {
    colours: { active: "The set being worked on", done: "Where it leads (green edge)" },
    NFAS,
    EPS,
    show,
    fields: [
      {
        name: "nfa",
        label: "NFA",
        type: "select",
        options: [...Object.entries(NFAS).map(([k, m]) => [k, m.label]), ["own", "Your own"]],
      },
      {
        name: "sym",
        label: "Arrow reads",
        type: "select",
        when: ["nfa", "own"],
        options: [
          ["a", "a"],
          ["b", "b"],
        ],
      },
    ],
    own,
    presets: Object.entries(NFAS)
      .map(([k, m]) => ({ label: m.label, raw: { nfa: k } }))
      .concat({ label: "Your own", raw: { nfa: "own", arrows: "0>0:a 0>0:b 0>1:a 1>2:b", accept: "2" } }),
    parseInput(raw) {
      if (raw.nfa === "own") {
        const count = raw.count || "3";
        if (!/^[1-9]\d*$/.test(count) || +count > MOST)
          return {
            ok: false,
            error: `Use 1 to ${MOST} states. With ${MOST}, the DFA can already need ${2 ** MOST}.`,
          };
        const m = own(raw.arrows, raw.accept, count);
        return m ? { ok: true, input: { nfa: "own", m } } : { ok: false, error: "Write arrows like 0>1:a." };
      }
      return NFAS[raw.nfa]
        ? { ok: true, input: { nfa: raw.nfa } }
        : { ok: false, error: "Pick one of the machines." };
    },
    generateSteps({ nfa, m = NFAS[nfa] }) {
      const first = closure(m, [m.start]).join("");
      const found = [first];
      const trans = {};
      let now = null;
      let sym = null;
      let target = null;
      const { steps, say } = Track(() => ({ nfa, m, found, trans, now, sym, target }));
      say(
        first.length > 1
          ? `Before reading anything, the NFA can be in ${show(
              first
            )}, thanks to the \u03b5 move. That set is the first DFA state.`
          : `The NFA starts in ${m.start}. So the first DFA state is the set ${show(first)}.`
      );
      /** Where each state of the set goes on c, in words. */
      const reasons = (set, c) => {
        if (!set) return `From ${"\u2205"}, read ${c}. From nowhere you can only get nowhere.`;
        const goes = (from) => [
          ...new Set(m.edges.filter(([u, , l]) => from.includes(u) && l.includes(c)).map((e) => e[1])),
        ];
        const added = [...step(m, set, c)].filter((q) => !goes(set).includes(q));
        const each =
          set.length > 3
            ? `Together its states reach ${show(goes(set).sort())}.`
            : `${[...set]
                .map((q) => `${q} goes to ${goes(q).sort().join(" and ") || "nothing"}`)
                .join(", ")}.`;
        return `From ${show(set)}, read ${c}: ${each}${
          added.length ? ` The ${EPS} move adds ${added.join(" and ")}.` : ""
        }`;
      };
      for (let i = 0; i < found.length; i++) {
        now = found[i];
        for (const c of m.alphabet) {
          sym = c;
          target = step(m, now, c);
          const fresh = !found.includes(target);
          if (fresh) found.push(target);
          (trans[now] ??= {})[c] = target;
          const result = target ? show(target) : "\u2205";
          say(
            `${reasons(now, c)} ${
              fresh
                ? `${result} is new, so it becomes a new DFA state.`
                : now === target
                ? `That is ${result} again, so it stays where it is.`
                : `That is ${result}, which we have already.`
            }`
          );
        }
      }
      now = sym = target = null;
      const acc = found.filter((f) => [...f].some((q) => m.accept.includes(q)));
      say(
        `No new sets are left, so the DFA is finished with ${found.length} state${
          found.length > 1 ? "s" : ""
        }. ${
          acc.length > 3
            ? `${acc.length} of them accept, because they contain an accepting NFA state.`
            : acc.length
            ? `${acc.map(show).join(" and ")} accept${acc.length > 1 ? "" : "s"}, because ${
                acc.length > 1 ? "they contain" : "it contains"
              } an accepting NFA state.`
            : "None of them accepts."
        }`
      );
      return steps;
    },
  };
})());
