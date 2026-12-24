/* Build a DFA whose states are sets of NFA states. */
const SubsetConstruction = (VISUALIZATIONS.SubsetConstruction = (() => {
  const EPS = "\u03b5";
  // place: where each DFA state goes in its picture. bends: curved arrows, "from>to".
  const NFAS = {
    ends: {
      label: "Ends in 01", alphabet: "01", start: "0", accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [["0", "0", "01"], ["0", "1", "0"], ["1", "2", "1"]],
      place: { 0: [80, 74], "01": [250, 74], "02": [420, 74] }, bends: { "01>02": -34, "02>01": -34, "02>0": -110 },
    },
    second: {
      label: "Second from the end is 1", alphabet: "01", start: "0", accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [["0", "0", "01"], ["0", "1", "1"], ["1", "2", "01"]],
      place: { 0: [80, 74], "01": [260, 74], "02": [80, 230], "012": [260, 230] }, bends: { "01>02": 34, "02>01": 34 },
    },
    dead: {
      label: "Starts with ab", alphabet: "ab", start: "0", accept: ["2"],
      states: { 0: [70, 74], 1: [200, 74], 2: [330, 74] },
      edges: [["0", "1", "a"], ["1", "2", "b"], ["2", "2", "ab"]],
      place: { 0: [80, 74], 1: [250, 74], 2: [420, 74], "": [250, 230] }, bends: {},
    },
    eps: {
      label: "With an \u03b5 move", alphabet: "ab", start: "0", accept: ["1"],
      states: { 0: [70, 74], 1: [200, 74] },
      edges: [["0", "0", "a"], ["0", "1", EPS], ["1", "1", "b"]],
      place: { "01": [80, 74], 1: [250, 74], "": [420, 74] }, bends: {},
    },
  };
  /* Your own NFA on states 0, 1, 2: arrows like "0>1:a", and the accepting states. */
  const own = (arrows, accept) => {
    const by = {};
    for (const x of String(arrows ?? "").split(/\s+/).filter(Boolean)) {
      const m = x.match(/^([012])>([012]):([ab])$/);
      if (!m) return null;
      (by[m[1] + m[2]] ??= new Set()).add(m[3]);
    }
    const sets = ["", "0", "1", "2", "01", "02", "12", "012"], place = {};
    // Around an ellipse no arrow has to cross a state.
    ["0", "01", "012", "02", "2", "12", "1", ""].forEach((k, i) => (place[k] = [330 - 270 * Math.cos((2 * Math.PI * i) / 8), 150 - 118 * Math.sin((2 * Math.PI * i) / 8)]));
    const bends = {};
    for (const u of sets) for (const v of sets) if (u !== v) bends[`${u}>${v}`] = 30;
    return {
      label: "Your own", alphabet: "ab", start: "0", accept: [...String(accept ?? "")], states: { 0: [70, 84], 1: [210, 84], 2: [350, 84] },
      edges: Object.entries(by).map(([uv, l]) => [uv[0], uv[1], [...l].sort().join("")]), place, bends,
      curve: Object.keys(by).filter(([u, v]) => u !== v && (by[v + u] || Math.abs(u - v) === 2)),
    };
  };
  const closure = (m, set) => {
    const out = new Set(set), todo = [...set];
    while (todo.length) { const u = todo.pop(); for (const [a, b, l] of m.edges) if (a === u && l === EPS && !out.has(b)) { out.add(b); todo.push(b); } }
    return [...out].sort();
  };
  const show = (set) => (set.length ? `{${[...set].join(", ")}}` : "\u2205");
  return {
    id: "subset-construction",
    NFAS,
    EPS,
    show,
    fields: [{ name: "nfa", label: "NFA", type: "select", options: [...Object.entries(NFAS).map(([k, m]) => [k, m.label]), ["own", "Your own"]] }, { name: "sym", label: "Arrow reads", type: "select", when: ["nfa", "own"], options: [["a", "a"], ["b", "b"]] }],
    own,
    presets: Object.entries(NFAS).map(([k, m]) => ({ label: m.label, raw: { nfa: k } })).concat({ label: "Your own", raw: { nfa: "own", arrows: "0>0:a 0>0:b 0>1:a 1>2:b", accept: "2" } }),
    parseInput: (raw) => (raw.nfa === "own" ? (own(raw.arrows, raw.accept) ? { ok: true, input: { nfa: "own", m: own(raw.arrows, raw.accept) } } : { ok: false, error: "Write arrows like 0>1:a." }) : NFAS[raw.nfa] ? { ok: true, input: { nfa: raw.nfa } } : { ok: false, error: "Pick one of the machines." }),
    generateSteps({ nfa, m = NFAS[nfa] }) {
      const first = closure(m, [m.start]).join("");
      const found = [first], trans = {};
      let now = null, sym = null, target = null;
      const { steps, say } = Track(() => ({ nfa, m, found, trans, now, sym, target }));
      say(first.length > 1 ? `Before reading anything, the NFA can be in ${show(first)}, thanks to the \u03b5 move. That set is the first DFA state.` : `The NFA starts in ${m.start}. So the first DFA state is the set ${show(first)}.`);
      for (let i = 0; i < found.length; i++) {
        now = found[i];
        for (const c of m.alphabet) {
          sym = c;
          const direct = [...new Set(m.edges.filter(([u, , l]) => now.includes(u) && l.includes(c)).map((e) => e[1]))].sort();
          target = closure(m, direct).join("");
          const fresh = !found.includes(target);
          if (fresh) found.push(target);
          (trans[now] ??= {})[c] = target;
          const lead = now === "" ? "From nowhere you can only get nowhere" : `From ${show(now)}, reading ${c} can lead to ${target ? show(target) : "nothing at all"}`;
          say(`${lead}. ${fresh ? `That is ${target ? "a new set, so it becomes a new DFA state" : "the dead state, \u2205"}.` : now === target ? "It stays where it is." : "We have that one already."}`);
        }
      }
      now = sym = target = null;
      const acc = found.filter((f) => [...f].some((q) => m.accept.includes(q)));
      say(`No new sets are left, so the DFA is finished with ${found.length} state${found.length > 1 ? "s" : ""}. ${acc.length ? `${acc.map(show).join(" and ")} accept${acc.length > 1 ? "" : "s"}, because ${acc.length > 1 ? "they contain" : "it contains"} an accepting NFA state.` : "None of them accepts."}`);
      return steps;
    },
  };
})());
