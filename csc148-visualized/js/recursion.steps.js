/* Frames and call tree for three recursive functions. No DOM in this file. */
const Recursion = (VISUALIZATIONS.Recursion = (() => {
  const CODE = {
    factorial: ["def factorial(n):", "    if n == 0:", "        return 1", "    return n * factorial(n - 1)"],
    fib: ["def fib(n):", "    if n < 2:", "        return n", "    return fib(n - 1) + fib(n - 2)"],
    nested: [
      "def nested_sum(obj):",
      "    if isinstance(obj, int):",
      "        return obj",
      "    total = 0",
      "    for item in obj:",
      "        total += nested_sum(item)",
      "    return total",
    ],
  };
  const NAME = { factorial: "factorial", fib: "fib", nested: "nested_sum" };
  const text = (v) => (Array.isArray(v) ? `[${v.map(text).join(", ")}]` : String(v));

  const parseInput = (raw) => {
    if (raw.fn === "nested") {
      const src = String(raw.list ?? "").trim();
      if (!/^\[[\d\s,[\]-]*\]$/.test(src))
        return { ok: false, error: "Write a list of whole numbers and lists, like [1, [2, 3]]." };
      let list;
      try {
        list = JSON.parse(src);
      } catch {
        return {
          ok: false,
          error: "The brackets or commas do not match up. Try something like [1, [2, 3], 4].",
        };
      }
      let calls = 0;
      let deepest = 0;
      let wide = 0;
      const walk = (v, d) => {
        calls++;
        deepest = Math.max(deepest, d);
        if (Array.isArray(v)) v.forEach((x) => walk(x, d + 1));
        else wide = Math.max(wide, Math.abs(v));
      };
      walk(list, 0);
      if (calls > 200)
        return {
          ok: false,
          error: `That list needs ${calls} calls, one for each number and each list. The limit is 200.`,
        };
      if (deepest > 30) return { ok: false, error: `That list is ${deepest} levels deep. The limit is 30.` };
      if (wide > 999) return { ok: false, error: "Use numbers from -999 to 999." };
      return { ok: true, input: { fn: "nested", arg: list } };
    }
    if (!CODE[raw.fn]) return { ok: false, error: "Pick a function." };
    const n = String(raw.n ?? "").trim();
    const max = raw.fn === "fib" ? 10 : 15;
    if (!/^\d+$/.test(n) || +n > max)
      return {
        ok: false,
        error: `For ${NAME[raw.fn]}, n must be a whole number from 0 to ${max}${
          raw.fn === "fib" ? ", because the tree grows quickly" : ""
        }.`,
      };
    return { ok: true, input: { fn: raw.fn, arg: +n } };
  };

  const generateSteps = ({ fn, arg }) => {
    const steps = [];
    const tree = [];
    const stack = [];
    const brief = (v) => {
      const t = text(v);
      return t.length > 40 ? t.slice(0, 39) + "\u2026" : t;
    };
    const label = (v) => `${NAME[fn]}(${brief(v)})`;
    const push = (codeLine, caption, returned = null) =>
      steps.push({
        caption,
        codeLine,
        state: { fn, stack: stack.map((f) => ({ ...f })), nodes: tree.map((t) => ({ ...t })), returned },
      });

    const call = (v, parent) => {
      const id = tree.length;
      tree.push({ id, parent, arg: text(v), status: "active", value: null });
      const caller = stack[stack.length - 1];
      if (caller) (caller.waiting = label(v)), (tree[caller.id].status = "waiting");
      const frame = { id, call: label(v), waiting: null, note: "", value: null };
      stack.push(frame);
      push(
        1,
        `${
          caller ? `${caller.call} pauses and calls ${label(v)}` : `Call ${label(v)}`
        }. A new frame goes on top of the stack.`
      );

      const finish = (codeLine, value, why) => {
        frame.value = value;
        tree[id].status = "returned";
        tree[id].value = value;
        push(codeLine, why, id);
        stack.pop();
        if (stack.length) {
          const back = stack[stack.length - 1];
          back.waiting = null;
          tree[back.id].status = "active";
        }
        return value;
      };

      if (fn === "factorial") {
        if (v === 0) return finish(3, 1, "n is 0, the base case. Return 1 without calling anything else.");
        frame.note = `${v} \u00d7 ?`;
        const rest = call(v - 1, id);
        frame.note = `${v} \u00d7 ${rest}`;
        return finish(
          4,
          v * rest,
          `factorial(${v - 1}) came back as ${rest}, so factorial(${v}) returns ${v} \u00d7 ${rest} = ${
            v * rest
          }.`
        );
      }
      if (fn === "fib") {
        if (v < 2) return finish(3, v, `n is ${v}, a base case. Return ${v} straight away.`);
        frame.note = "? + ?";
        const one = call(v - 1, id);
        frame.note = `${one} + ?`;
        const two = call(v - 2, id);
        frame.note = `${one} + ${two}`;
        return finish(
          4,
          one + two,
          `Both calls are back, so fib(${v}) returns ${one} + ${two} = ${one + two}.`
        );
      }
      if (!Array.isArray(v))
        return finish(3, v, `${v} is a number, not a list, so this is the base case. Return ${v}.`);
      let total = 0;
      frame.note = "total = 0";
      if (!v.length) return finish(7, 0, "The list is empty, so the loop never runs. Return 0.");
      for (const item of v) {
        const got = call(item, id);
        total += got;
        frame.note = `total = ${total}`;
        push(6, `Back in ${frame.call}, add ${got} to total. It is now ${total}.`);
      }
      return finish(7, total, `Every item has been added, so ${frame.call} returns ${total}.`);
    };

    const answer = call(arg, null);
    push(
      undefined,
      `The stack is empty again and the answer is ${answer}. It took ${tree.length} call${
        tree.length === 1 ? "" : "s"
      }, with at most ${Math.max(...steps.map((s) => s.state.stack.length))} on the stack at once.`
    );
    // The view lays out the whole tree at once, so calls never move.
    const plan = tree.map(({ id, parent, arg: a }) => ({ id, parent, arg: a }));
    const tallest = Math.max(...steps.map((s) => s.state.stack.length));
    for (const s of steps) Object.assign(s.state, { plan, tallest });
    return steps;
  };

  const base = { fn: "factorial", n: "4", list: "[1, [2, 3], 4]" };
  return {
    colours: { active: "Running now", done: "Returned" },
    codeTitle: "Python",
    pseudocode: ({ fn }) => CODE[fn],
    fields: [
      {
        name: "fn",
        label: "Function",
        type: "select",
        options: [
          ["factorial", "factorial"],
          ["fib", "fib"],
          ["nested", "nested_sum"],
        ],
      },
      {
        name: "n",
        label: "n",
        type: "text",
        numeric: true,
        hint: "Up to 15 for factorial, up to 10 for fib.",
        when: ["fn", "factorial", "fib"],
      },
      {
        name: "list",
        label: "List",
        type: "text",
        hint: "Whole numbers and lists, like [1, [2, 3], 4].",
        when: ["fn", "nested"],
      },
    ],
    presets: [
      { label: "Factorial", raw: base },
      { label: "Fibonacci", raw: { ...base, fn: "fib", n: "4" } },
      { label: "Nested list sum", raw: { ...base, fn: "nested", list: "[1, [2, 3], [4, [5]]]" } },
      { label: "Empty lists inside", raw: { ...base, fn: "nested", list: "[[], [7, []], 2]" } },
      { label: "Straight to the base case", raw: { ...base, n: "0" } },
    ],
    parseInput,
    generateSteps,
  };
})());
