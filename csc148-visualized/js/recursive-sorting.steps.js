/* Mergesort and quicksort drawn as levels of smaller and smaller lists. */
const RecursiveSorting = (VISUALIZATIONS.RecursiveSorting = (() => {
  const CODE = {
    merge: [
      "def mergesort(lst):",
      "    if len(lst) < 2: return lst",
      "    mid = len(lst) // 2",
      "    left = mergesort(lst[:mid])",
      "    right = mergesort(lst[mid:])",
      "    return merge(left, right)",
    ],
    quick: [
      "def quicksort(lst):",
      "    if len(lst) < 2: return lst",
      "    pivot = lst[0]",
      "    smaller, bigger = partition(lst[1:], pivot)",
      "    return quicksort(smaller) + [pivot] + quicksort(bigger)",
    ],
  };
  return {
    colours: { active: "Being split or merged", done: "Sorted" },
    pseudocode: ({ algo }) => CODE[algo],
    fields: [
      { name: "list", label: "List", type: "text", hint: "Whole numbers, separated by spaces." },
      {
        name: "algo",
        label: "Algorithm",
        type: "select",
        options: [
          ["merge", "Mergesort"],
          ["quick", "Quicksort"],
        ],
      },
    ],
    presets: [
      { label: "Mergesort", raw: { list: "5 2 8 1 9 3 7 4", algo: "merge" } },
      { label: "Quicksort", raw: { list: "5 2 8 1 9 3 7 4", algo: "quick" } },
      { label: "Quicksort, already sorted", raw: { list: "1 2 3 4 5 6", algo: "quick" } },
    ],
    parseInput(raw) {
      const a = Parse.numbers(raw.list, { min: 2, max: 50, lo: -99, hi: 999 });
      return a.error ? { ok: false, error: a.error } : { ok: true, input: { list: a.value, algo: raw.algo } };
    },
    generateSteps({ list, algo }) {
      const parts = []; // {id, depth, at, items, state}
      let now = [];
      let compares = 0;
      let pivot = null;
      let merging = null;
      const { steps, say } = Track(() => ({ n: list.length, parts, now, compares, pivot, merging, algo }));
      const add = (depth, at, items) => {
        const p = { id: parts.length, depth, at, items, state: items.length < 2 ? "sorted" : "new" };
        parts.push(p);
        return p;
      };
      const root = add(
        0,
        0,
        list.map((v, i) => ({ v, id: i }))
      );
      const few = (items) =>
        Draw.some(
          items.map((x) => x.v),
          8
        );
      const show = (p) => few(p.items) || "nothing";
      say(
        algo === "merge"
          ? "Split until every list has one item. A list of one is already sorted."
          : "Pick the first item as the pivot. Put smaller items on its left and the rest on its right.",
        {},
        1
      );
      const merge = (p) => {
        if (p.items.length < 2) return;
        const mid = p.items.length >> 1;
        const l = add(p.depth + 1, p.at, p.items.slice(0, mid));
        const r = add(p.depth + 1, p.at + mid, p.items.slice(mid));
        p.state = "open";
        now = [l.id, r.id];
        say(`Split ${show(p)} in the middle.`, {}, 3);
        merge(l);
        merge(r);
        const out = [];
        const a = l.items.slice();
        const b = r.items.slice();
        while (a.length || b.length) {
          if (a.length && b.length) compares++;
          out.push(!b.length || (a.length && a[0].v <= b[0].v) ? a.shift() : b.shift());
        }
        now = [l.id, r.id];
        merging = p.id;
        say(`Merge ${show(l)} with ${show(r)}. Keep taking the smaller of the two front items.`, {}, 6);
        p.items = out;
        p.state = "sorted";
        now = [p.id];
        merging = null;
        say(`That gives ${show(p)}.`, {}, 6);
      };
      const quick = (p) => {
        if (p.items.length < 2) return;
        const [pv, ...rest] = p.items;
        pivot = pv.id;
        now = [p.id];
        say(`Sort ${show(p)}. The pivot is ${pv.v}.`, {}, 3);
        compares += rest.length;
        const small = rest.filter((x) => x.v < pv.v);
        const big = rest.filter((x) => x.v >= pv.v);
        const l = small.length ? add(p.depth + 1, p.at, small) : null;
        const m = add(p.depth + 1, p.at + small.length, [pv]);
        const r = big.length ? add(p.depth + 1, p.at + small.length + 1, big) : null;
        p.state = "open";
        now = [m.id];
        say(
          `Smaller: ${few(small) || "none"}. The rest: ${few(big) || "none"}. The pivot ${
            pv.v
          } is now in its final place.`,
          {},
          4
        );
        if (l) quick(l);
        if (r) quick(r);
      };
      (algo === "merge" ? merge : quick)(root);
      now = [];
      pivot = null;
      const answer = (
        algo === "merge"
          ? root.items
          : parts
              .filter((p) => p.state === "sorted")
              .sort((a, b) => a.at - b.at)
              .flatMap((p) => p.items)
      ).map((x) => x.v);
      const depth = Math.max(...parts.map((p) => p.depth));
      say(
        `Sorted: ${Draw.some(answer, 8)}. That took ${compares} comparisons and ${depth} level${
          depth > 1 ? "s" : ""
        }.${
          algo === "quick" && depth === list.length - 1 && depth > 2
            ? " Each split only removed the pivot, which is the worst case."
            : ""
        }`,
        { answer }
      );
      return steps;
    },
  };
})());
