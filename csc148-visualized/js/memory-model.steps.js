/* Short Python programs run against a small model of objects and ids. */
const MemoryModel = (VISUALIZATIONS.MemoryModel = (() => {
  /* Each line: [code, what it does to the model, caption]. */
  const PROGRAMS = {
    alias: {
      label: "Two names, one list",
      lines: [
        ["a = [1, 2]", (m) => m.bind("a", m.list([1, 2])), "Make a list and call it a."],
        ["b = a", (m) => m.bind("b", m.get("a")), "Give the same list a second name. No list is copied."],
        ["b.append(3)", (m) => m.obj("b").items.push(3), "Change the list through b."],
        ["print(a)", (m) => m.print("a"), "a shows the 3 as well, because there was only ever one list."],
      ],
    },
    copy: {
      label: "A real copy",
      lines: [
        ["a = [1, 2]", (m) => m.bind("a", m.list([1, 2])), "Make a list and call it a."],
        ["b = a[:]", (m) => m.bind("b", m.list(m.obj("a").items)), "A slice makes a new list with the same items."],
        ["b.append(3)", (m) => m.obj("b").items.push(3), "Change the list that b refers to."],
        ["print(a)", (m) => m.print("a"), "a is untouched. These are two separate lists."],
      ],
    },
    call: {
      label: "Lists as arguments",
      lines: [
        ["def add(x):", null, null],
        ["    x.append(9)", (m) => m.obj("x").items.push(9), "Mutating x changes the caller's list, since it is the same one."],
        ["    x = [0]", (m) => m.bind("x", m.list([0])), "Assigning to x only moves the name x. The caller's list is not affected."],
        ["    ", null, null],
        ["a = [1, 2]", (m) => m.bind("a", m.list([1, 2])), "Make a list and call it a."],
        ["add(a)", (m) => { m.push("add"); m.bind("x", m.get("a", 0)); }, "Calling add gives the list another name, x, inside a new frame."],
        ["print(a)", (m) => m.print("a"), "The append is visible here. The assignment to x is not."],
      ],
      order: [4, 5, 1, 2, "return", 6],
    },
    nested: {
      label: "Lists inside lists",
      lines: [
        ["row = [0, 0]", (m) => m.bind("row", m.list([0, 0])), "Make one row."],
        ["grid = [row, row]", (m) => m.bind("grid", m.list([m.ref(m.get("row")), m.ref(m.get("row"))])), "The grid holds the same row twice, not two rows."],
        ["grid[0][0] = 7", (m) => (m.objs[m.obj("grid").items[0].ref].items[0] = 7), "Set one place in the first row."],
        ["print(grid)", (m) => m.print("grid"), "Both rows changed, because they are one list."],
      ],
    },
  };
  const model = () => {
    const m = {
      frames: [{ name: "main", vars: {} }],
      objs: {},
      out: null,
      n: 0,
      list(items) { const id = "id" + ++m.n; m.objs[id] = { id, items: structuredClone(items) }; return id; },
      ref: (id) => ({ ref: id }),
      get: (v, f = m.frames.length - 1) => m.frames[f].vars[v],
      bind(v, id) { m.frames.at(-1).vars[v] = id; },
      obj: (v) => m.objs[m.get(v)],
      push(name) { m.frames.push({ name, vars: {} }); },
      show: (id) => `[${m.objs[id].items.map((x) => (x.ref ? m.show(x.ref) : x)).join(", ")}]`,
      print(v) { m.out = m.show(m.get(v)); },
    };
    return m;
  };
  return {
    id: "memory-model",
    PROGRAMS,
    codeTitle: "Program",
    pseudocode: ({ program }) => PROGRAMS[program].lines.map((l) => l[0]),
    fields: [],
    presets: Object.entries(PROGRAMS).map(([k, p]) => ({ label: p.label, raw: { program: k } })),
    parseInput: (raw) => ({ ok: true, input: { program: raw.program } }),
    generateSteps({ program }) {
      const p = PROGRAMS[program], m = model();
      let code = "", hot = null;
      const { steps, say } = Track(() => ({ frames: m.frames, objs: Object.values(m.objs), out: m.out, code, hot }));
      say("Variables are on the left. The lists they refer to are on the right.");
      for (const i of p.order || p.lines.keys()) {
        if (i === "return") {
          m.frames.pop();
          code = "(add returns)";
          hot = null;
          say("add returns. Its frame disappears, and nothing refers to the new list any more.");
          continue;
        }
        const [text, run, caption] = p.lines[i], before = JSON.stringify(m.objs);
        run(m);
        code = text.trim();
        const now = JSON.parse(before);
        hot = Object.values(m.objs).find((o) => JSON.stringify(now[o.id]) !== JSON.stringify(o))?.id ?? null;
        say(caption, {}, i + 1);
      }
      return steps;
    },
  };
})());
