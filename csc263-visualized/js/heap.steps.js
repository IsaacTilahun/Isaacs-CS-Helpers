/* A max-heap in an array, positions from 1. */
const Heap = (VISUALIZATIONS.Heap = (() => {
  const CODE = {
    insert: [
      "insert(A, x):",
      "  append x to A; i = length",
      "  while i > 1 and A[i] > A[i // 2]:",
      "    swap them; i = i // 2",
    ],
    extract: [
      "extract_max(A):",
      "  top = A[1]; move the last item to A[1]; i = 1",
      "  while a child of i is larger:",
      "    swap with the larger child; i = its position",
      "  return top",
    ],
    build: [
      "build(A):",
      "  for i = length // 2 down to 1:",
      "    while a child of i is larger:",
      "      swap with the larger child; i = its position",
    ],
  };
  const isHeap = (a) => a.every((x, i) => i === 0 || a[(i - 1) >> 1] >= x);
  return {
    colours: { active: "Being moved", done: "Compared with it, or removed" },
    isHeap,
    pseudocode: ({ op }) => CODE[op],
    fields: [
      { name: "list", label: "Array", type: "text", hint: "Whole numbers, separated by spaces." },
      {
        name: "op",
        label: "What to do",
        type: "select",
        options: [
          ["insert", "Insert"],
          ["extract", "Remove the largest"],
          ["build", "Turn any array into a heap"],
        ],
      },
      { name: "x", label: "New item", type: "text", numeric: true, when: ["op", "insert"] },
    ],
    presets: [
      { label: "Insert", raw: { list: "42 30 25 12 18 7 9 3", op: "insert", x: "38" } },
      { label: "Remove the largest", raw: { list: "42 38 25 30 18 7 9 3 12", op: "extract", x: "" } },
      { label: "Build a heap", raw: { list: "3 18 7 42 12 25 9", op: "build", x: "" } },
      { label: "Already in place", raw: { list: "42 30 25 12 18", op: "insert", x: "10" } },
    ],
    parseInput(raw) {
      const a = Parse.numbers(raw.list, { min: 1, max: 100, lo: -99, hi: 999 });
      if (a.error) return { ok: false, error: a.error };
      if (raw.op !== "build") {
        const bad = a.value.findIndex((x, i) => i && a.value[(i - 1) >> 1] < x);
        if (bad > 0)
          return {
            ok: false,
            error: `This is not a heap yet: ${a.value[bad]} is larger than its parent ${
              a.value[(bad - 1) >> 1]
            }. Pick "Turn any array into a heap" first.`,
          };
      }
      const x =
        raw.op === "insert"
          ? Parse.whole(raw.x, { name: "The new item", lo: -99, hi: 999 })
          : { value: null };
      return x.error
        ? { ok: false, error: x.error }
        : { ok: true, input: { list: a.value, op: raw.op, x: x.value } };
    },
    generateSteps({ list, op, x }) {
      const A = list.map((v, i) => ({ v, id: i }));
      let hot = [];
      let swapped = false;
      let out = null;
      let fixed = op === "build" ? list.length >> 1 : null;
      const { steps, say } = Track(() => ({ A, hot, swapped, out, fixed }));
      const swap = (i, j) => {
        [A[i - 1], A[j - 1]] = [A[j - 1], A[i - 1]];
      };
      const v = (i) => A[i - 1].v;
      const sink = (i, line) => {
        let moved = false;
        while (true) {
          const kids = [2 * i, 2 * i + 1].filter((k) => k <= A.length);
          if (!kids.length) {
            hot = [i];
            swapped = false;
            if (moved) say(`${v(i)} has no children here, so it stops.`, {}, line);
            return;
          }
          const big = kids.length > 1 && v(kids[1]) > v(kids[0]) ? kids[1] : kids[0];
          swapped = false;
          hot = [i, big];
          if (v(big) <= v(i)) {
            say(
              `${v(i)} is not smaller than ${kids.length > 1 ? "either child" : "its child"}, so it stays.`,
              {},
              line
            );
            return;
          }
          say(
            `Position ${i}: the ${kids.length > 1 ? "larger" : "only"} child of ${v(i)} is ${v(
              big
            )}, which is bigger.`,
            {},
            line
          );
          swap(i, big);
          swapped = true;
          hot = [big, i];
          moved = true;
          say(`Swap them. ${v(big)} moves down to position ${big}.`, {}, line + 1);
          i = big;
        }
      };
      if (op === "insert") {
        say(
          "In a max-heap every parent is at least as big as its children. So the largest item is at the top."
        );
        A.push({ v: x, id: list.length });
        let i = A.length;
        hot = [i];
        say(
          `Put ${x} in the next free place, position ${i}. The shape is right, but the order may not be.`,
          {},
          2
        );
        while (i > 1) {
          const p = i >> 1;
          hot = [i, p];
          swapped = false;
          if (v(i) <= v(p)) {
            say(`Its parent, at position ${p}, is ${v(p)}. That is not smaller, so ${x} stays here.`, {}, 3);
            break;
          }
          say(
            `Its parent, at position ${i} // 2 = ${p}, is ${v(
              p
            )}. That is smaller than ${x}, so ${x} must move up.`,
            {},
            3
          );
          swap(i, p);
          i = p;
          hot = [p];
          swapped = true;
          say(`Swap them. ${x} moves up to position ${p}.`, {}, 4);
        }
        hot = [];
        say(`Done. The largest item is ${v(1)}. ${x} only ever met items on one path to the top.`);
      } else if (op === "extract") {
        hot = [1];
        say(`The largest item is always at the top: ${v(1)}.`, {}, 1);
        out = v(1);
        const last = A.pop();
        if (A.length) {
          A[0] = last;
          say(
            `Take ${out} out, and move the last item, ${last.v}, into the hole. Now the order is wrong at the top.`,
            {},
            2
          );
          sink(1, 3);
        }
        hot = [];
        swapped = false;
        say(
          A.length
            ? `Done. ${out} is out, and the next largest, ${v(1)}, is at the top.`
            : `${out} was the only item. The heap is empty.`,
          {},
          5
        );
      } else {
        say(
          fixed
            ? `Nothing is in order yet. Positions ${
                fixed + 1
              } and up have no children, so they are fine as they are.`
            : "One item is always a heap.",
          {},
          1
        );
        for (let i = list.length >> 1; i >= 1; i--) {
          fixed = i - 1;
          sink(i, 3);
        }
        hot = [];
        swapped = false;
        say(
          `Done. The largest item, ${v(
            1
          )}, is at the top. Working from the back means everything below is already a heap.`
        );
      }
      return steps;
    },
  };
})());
