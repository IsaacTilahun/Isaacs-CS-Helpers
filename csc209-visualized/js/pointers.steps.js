/*
 * Short C programs run by hand against a small model of the stack and heap.
 * The model hands out addresses and tracks frames and blocks. No DOM.
 */
const Pointers = (VISUALIZATIONS.Pointers = (() => {
  const hex = (a) => (a === 0 ? "NULL" : "0x" + a.toString(16));
  const SIZE = { int: 4, ptr: 8 };

  const machine = () => {
    const frames = [];
    const heap = [];
    const steps = [];
    let nextHeap = 0x5a10;
    const cells = () => [...frames.flatMap((f) => f.cells), ...heap.flatMap((b) => b.cells)];
    const m = {
      call(name) {
        // Each deeper frame sits at lower addresses.
        frames.push({ name, cells: [], next: 0x7f80 - frames.length * 0x40 });
      },
      ret() {
        frames.pop();
      },
      declare(name, type, value = null) {
        const f = frames[frames.length - 1];
        f.next = Math.ceil(f.next / SIZE[type]) * SIZE[type];
        const c = { name, type, addr: f.next, value };
        f.cells.push(c);
        f.next += SIZE[type];
        return c.addr;
      },
      declareArray(name, values) {
        return values.map((v, i) => m.declare(`${name}[${i}]`, "int", v))[0];
      },
      find: (addr) => cells().find((c) => c.addr === addr),
      byName: (name) => frames[frames.length - 1].cells.find((c) => c.name === name),
      set(name, value) {
        m.byName(name).value = value;
      },
      store(addr, value) {
        m.find(addr).value = value;
      },
      malloc(count) {
        // A freed block of the same size is handed out again, as real allocators often do.
        const again = heap.find((b) => b.status === "freed" && b.cells.length === count);
        if (again) {
          again.status = "live";
          return again.addr;
        }
        const addr = nextHeap;
        heap.push({
          addr,
          status: "live",
          cells: Array.from({ length: count }, (_, i) => ({
            name: "",
            type: "int",
            addr: addr + i * 4,
            value: null,
          })),
        });
        nextHeap += Math.ceil((count * 4) / 16) * 16 + 16;
        return addr;
      },
      free(addr) {
        heap.find((b) => b.addr === addr).status = "freed";
      },
      /** Blocks that no pointer refers to any more are leaked. */
      leakCheck() {
        const held = new Set(
          cells()
            .filter((c) => c.type === "ptr")
            .map((c) => c.value)
        );
        for (const b of heap)
          if (b.status === "live" && !b.cells.some((c) => held.has(c.addr))) b.status = "leaked";
      },
      step(codeLine, caption, { active = [], bad = [], ghost = null } = {}) {
        steps.push({
          caption,
          codeLine,
          state: JSON.parse(JSON.stringify({ frames, heap, active, bad, ghost })),
        });
      },
      steps,
    };
    return m;
  };

  const PROGRAMS = {
    arithmetic: {
      code: [
        "int main(void) {",
        "  int a[4] = {10, 20, 30, 40};",
        "  int *p = a;",
        "  p = p + 2;",
        "  *p = 99;",
        "  int x = *(p + 1);",
        "  long n = p - a;",
        "  return 0;",
        "}",
      ],
      run(m) {
        m.call("main");
        m.step(1, "main starts, and it gets a frame on the stack for its local variables.");
        const a = m.declareArray("a", [10, 20, 30, 40]);
        m.step(
          2,
          "The array a is four ints side by side. Each int takes 4 bytes, so the addresses go up by 4.",
          { active: [a, a + 4, a + 8, a + 12] }
        );
        const p = m.declare("p", "ptr", a);
        m.step(
          3,
          `Used as a value, a becomes the address of its first element, ${hex(
            a
          )}. That address is stored in p.`,
          { active: [p] }
        );
        m.set("p", a + 8);
        m.step(
          4,
          `p + 2 means two ints further along, not two bytes. The address goes up by 8, to ${hex(a + 8)}.`,
          { active: [p] }
        );
        m.store(a + 8, 99);
        m.step(
          5,
          "*p = 99 follows the address in p and writes there. That cell is a[2], so the array changes.",
          { active: [a + 8] }
        );
        const x = m.declare("x", "int", 40);
        m.step(
          6,
          "*(p + 1) reads the int just after the one p points to, which is a[3]. p itself does not move.",
          { active: [a + 12, x] }
        );
        const n = m.declare("n", "ptr", 2);
        m.byName("n").type = "long";
        m.step(
          7,
          "Subtracting two pointers into the same array gives the number of elements between them: 2, not 8.",
          { active: [n] }
        );
        m.ret();
        m.step(
          8,
          "main returns and its frame is gone. Nothing was allocated on the heap, so there is nothing to free."
        );
      },
    },
    malloc: {
      code: [
        "int main(void) {",
        "  int *p = malloc(3 * sizeof(int));",
        "  for (int i = 0; i < 3; i++)",
        "    p[i] = i * i;",
        "  free(p);",
        "  p = NULL;",
        "  return 0;",
        "}",
      ],
      run(m) {
        m.call("main");
        m.step(1, "main starts with an empty heap.");
        const block = m.malloc(3);
        const p = m.declare("p", "ptr", block);
        m.step(
          2,
          `malloc reserves 12 bytes on the heap and returns the address of the first one, ${hex(
            block
          )}. The contents are not set to anything yet.`,
          { active: [p, block, block + 4, block + 8] }
        );
        const i = m.declare("i", "int", 0);
        for (let k = 0; k < 3; k++) {
          m.set("i", k);
          m.store(block + 4 * k, k * k);
          m.step(
            4,
            `p[${k}] is the int ${k} place${k === 1 ? "" : "s"} after the start of the block, at ${hex(
              block + 4 * k
            )}. Store ${k * k} there.`,
            { active: [i, block + 4 * k] }
          );
        }
        m.byName("i").name = "(unused)";
        m.byName("(unused)").value = null;
        m.free(block);
        m.step(
          5,
          "free gives the block back. p still holds the same address, but the program may no longer use it.",
          { active: [p] }
        );
        m.set("p", 0);
        m.step(
          6,
          "Setting p to NULL means an accidental *p fails straight away instead of quietly touching memory that belongs to someone else.",
          { active: [p] }
        );
        m.ret();
        m.step(8, "main returns. The one malloc was matched by one free, so nothing leaked.");
      },
    },
    leak: {
      code: [
        "void greet(int n) {",
        "  int *buf = malloc(2 * sizeof(int));",
        "  buf[0] = n;",
        "}",
        "",
        "int main(void) {",
        "  greet(7);",
        "  greet(8);",
        "  return 0;",
        "}",
      ],
      run(m) {
        m.call("main");
        m.step(6, "main starts. It has no local variables of its own.");
        [7, 8].forEach((n, round) => {
          m.call("greet");
          const arg = m.declare("n", "int", n);
          m.step(1, `main calls greet(${n}), which gets its own frame with its own copy of n.`, {
            active: [arg],
          });
          const b = m.malloc(2);
          const buf = m.declare("buf", "ptr", b);
          m.step(
            2,
            `greet reserves ${
              round ? "another" : "a"
            } block on the heap. The only record of where it is, ${hex(b)}, is in the local variable buf.`,
            { active: [buf, b, b + 4] }
          );
          m.store(b, n);
          m.step(3, `Store ${n} at the start of the block.`, { active: [b] });
          m.ret();
          m.leakCheck();
          m.step(
            4,
            round
              ? "The second block is lost in the same way. Call greet in a loop and the program slowly eats all its memory."
              : "greet returns and buf disappears with its frame. The block is still reserved, but no pointer to it is left, so it can never be freed."
          );
        });
        m.ret();
        m.step(
          9,
          "When the program ends, the system takes everything back. But a server runs for weeks without ending, and that is why leaks matter."
        );
      },
    },
    dangling: {
      code: [
        "int main(void) {",
        "  int *p = malloc(2 * sizeof(int));",
        "  int *q = p;",
        "  *p = 5;",
        "  free(p);",
        "  p = NULL;",
        "  int *r = malloc(2 * sizeof(int));",
        "  *r = 8;",
        "  *q = 1;",
        '  printf("%d\\n", *r);',
        "}",
      ],
      run(m) {
        m.call("main");
        const b = m.malloc(2);
        const p = m.declare("p", "ptr", b);
        m.step(2, `Reserve a block at ${hex(b)} and keep its address in p.`, { active: [p, b, b + 4] });
        const q = m.declare("q", "ptr", b);
        m.step(3, "q = p copies the address, not the block. Now two pointers refer to the same memory.", {
          active: [q],
        });
        m.store(b, 5);
        m.step(4, "Write 5 through p. Reading through q would now give 5 as well.", { active: [b] });
        m.free(b);
        m.step(5, "Free the block. Both p and q still hold its address, so both are dangling.", {
          bad: [p, q],
        });
        m.set("p", 0);
        m.step(6, "p is safely NULL now. q is not: nobody updated the copy.", { active: [p], bad: [q] });
        const r = m.declare("r", "ptr", m.malloc(2));
        m.step(
          7,
          `malloc may hand out the same block again, and here it does. r gets ${hex(
            b
          )}, the address q is still holding.`,
          { active: [r], bad: [q] }
        );
        m.store(b, 8);
        m.step(8, "Write 8 through r. This is r's memory now.", { active: [r, b], bad: [q] });
        m.store(b, 1);
        m.step(
          9,
          "The bug: writing through q changes r's data. C makes no promise about what happens then, and here it does not even crash.",
          { bad: [q, b] }
        );
        m.step(
          10,
          "The program prints 1 instead of 8. The bug is line 9: it uses q after line 5 freed the block. The damage only shows up here.",
          { active: [r], bad: [b] }
        );
      },
    },
    local: {
      code: [
        "int *make(void) {",
        "  int n = 42;",
        "  return &n;",
        "}",
        "",
        "int main(void) {",
        "  int *p = make();",
        "  int x = *p;",
        "  return 0;",
        "}",
      ],
      run(m) {
        m.call("main");
        const p = m.declare("p", "ptr", null);
        m.step(6, "main starts. p has space but no value yet.");
        m.call("make");
        const n = m.declare("n", "int", 42);
        m.step(2, `make has its own frame below main's, with n at ${hex(n)}.`, { active: [n] });
        m.step(
          3,
          `make returns the address of n, ${hex(
            n
          )}. Compilers warn about this line, and the next step shows why.`,
          { active: [n] }
        );
        m.ret();
        m.set("p", n);
        m.step(
          7,
          `make's frame is gone, and n with it. p holds ${hex(
            n
          )}, an address that no longer belongs to any variable.`,
          { bad: [p], ghost: n }
        );
        const x = m.declare("x", "int", null);
        m.step(
          8,
          "Reading *p is undefined behaviour: C makes no promise. It might give 42, or garbage, or crash, and it can change from day to day.",
          { bad: [p, x], ghost: n }
        );
        m.step(
          9,
          "To hand back something that stays after the function ends, use malloc, or let the caller provide the space.",
          { bad: [p, x], ghost: n }
        );
      },
    },
  };

  /* Your own moves on int a[4], written as "p++", "*p = 7", "p = &a[2]", "p = malloc" or "free". */
  const LINE = {
    "p++": "p++;",
    "p--": "p--;",
    "p = malloc": "p = malloc(2 * sizeof(int));",
    free: "free(p);",
    "p = NULL": "p = NULL;",
  };
  const own = (ops) => {
    const m = machine();
    const code = ["int a[4] = {10, 20, 30, 40};", "int *p = a;"];
    m.call("main");
    const a = m.declareArray("a", [10, 20, 30, 40]);
    m.step(1, "Four ints side by side. Each takes 4 bytes, so the addresses go up by 4.", {
      active: [a, a + 4, a + 8, a + 12],
    });
    const p = m.declare("p", "ptr", a);
    const at = () => m.byName("p").value;
    m.step(2, `p holds the address of the first one, ${hex(a)}.`, { active: [p] });
    let freed = null;
    for (const op of ops) {
      code.push(LINE[op] || op + ";");
      const n = code.length;
      const v = at();
      const inA = v >= a && v < a + 16;
      const w = op.match(/^\*p = (-?\d+)$/);
      const to = op.match(/^p = &a\[(\d)\]$/);
      if (op === "p++" || op === "p--") {
        const d = op === "p++" ? 4 : -4;
        if (!m.find(v + d) || (inA && (v + d < a || v + d >= a + 16)))
          return {
            error: v
              ? "That would point outside the block, and using it there is undefined behaviour."
              : "p is NULL. Point it at something first.",
          };
        m.set("p", v + d);
        m.step(
          n,
          `One int ${d > 0 ? "forward" : "back"} is 4 bytes, so the address goes from ${hex(v)} to ${hex(
            v + d
          )}.`,
          { active: [p] }
        );
      } else if (to) {
        m.set("p", a + 4 * to[1]);
        m.leakCheck();
        m.step(n, `& gives an address. p now holds the address of a[${to[1]}], ${hex(a + 4 * to[1])}.`, {
          active: [p],
        });
      } else if (w) {
        if (+w[1] > 2147483647) return { error: "That does not fit in an int. The largest is 2147483647." };
        if (!v) return { error: "p is NULL. Writing through it crashes the program." };
        m.store(v, +w[1]);
        const bad = v === freed || v === freed + 4;
        m.step(
          n,
          bad
            ? "That block was freed. Writing there is undefined behaviour, and nothing stops you."
            : `Follow the address in p and write ${w[1]} there.${
                inA ? ` That cell is a[${(v - a) / 4}].` : ""
              }`,
          bad ? { bad: [p, v] } : { active: [v] }
        );
      } else if (op === "p = malloc") {
        const b = m.malloc(2);
        if (b === freed) freed = null;
        m.set("p", b);
        m.leakCheck();
        m.step(n, `malloc reserves 8 bytes on the heap and returns the address, ${hex(b)}.`, {
          active: [p, b, b + 4],
        });
      } else if (op === "free") {
        if (!v || inA || v === freed)
          return {
            error: inA
              ? "a is on the stack. Only a pointer from malloc can be freed."
              : v
              ? "This block was already freed. Freeing it twice is a bug."
              : "p is NULL. free(NULL) does nothing.",
          };
        if (!m.steps.at(-1).state.heap.some((b) => b.addr === v))
          return { error: "free needs the address malloc returned, the start of the block." };
        m.free(v);
        freed = v;
        m.step(n, "The block is given back, but p still holds its address. p is dangling now.", { bad: [p] });
      } else if (op === "p = NULL") {
        m.set("p", 0);
        m.leakCheck();
        m.step(n, "p points at nothing now, so using it by accident crashes at once.", { active: [p] });
      } else
        return { error: `Cannot read "${op.slice(0, 20)}". Try p++, *p = 7, p = &a[2], p = malloc or free.` };
    }
    return { steps: m.steps, code };
  };
  const opsOf = (t) =>
    String(t ?? "")
      .split("\n")
      .map((l) => l.trim().replace(/;$/, ""))
      .filter(Boolean);

  const parseInput = (raw) => {
    if (raw.program !== "own") return fixed(raw);
    const ops = opsOf(raw.ops);
    if (ops.length > 200) return { ok: false, error: Parse.over(ops.length, 200, "lines") };
    const r = own(ops);
    return r.error ? { ok: false, error: r.error } : { ok: true, input: { program: "own", ops } };
  };
  const fixed = (raw) =>
    PROGRAMS[raw.program]
      ? { ok: true, input: { program: raw.program } }
      : { ok: false, error: "Pick one of the programs." };

  return {
    colours: {
      active: "Read or written by this line",
      done: "Reserved on the heap",
      error: "Leaked, or used after it was gone",
    },
    nameAt: (s, addr) => s.frames.flatMap((f) => f.cells).find((c) => c.addr === addr)?.name || "",
    pseudocode: ({ program, ops }) => (ops ? own(ops) : PROGRAMS[program]).code,
    codeTitle: "Program",
    fields: [],
    presets: [
      { label: "Your own moves", raw: { program: "own", ops: "p++" } },
      { label: "Pointer arithmetic", raw: { program: "arithmetic" } },
      { label: "malloc and free", raw: { program: "malloc" } },
      { label: "Memory leak", raw: { program: "leak" } },
      { label: "Dangling pointer", raw: { program: "dangling" } },
      { label: "Returning a local", raw: { program: "local" } },
    ],
    parseInput,
    generateSteps: ({ program, ops }) => {
      if (ops) return own(ops).steps;
      const m = machine();
      PROGRAMS[program].run(m);
      return m.steps;
    },
    hex,
    machine,
  };
})());
