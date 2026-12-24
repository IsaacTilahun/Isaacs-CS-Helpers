/* Mergesort that also counts the pairs that are out of order. */
const CountingInversions = (VISUALIZATIONS.CountingInversions = (() => ({
  colours: { active: "Placed in this step", done: "In order", error: "Larger numbers it jumps over" },
  pseudocode: [
    "count(A):",
    "  if A has one item: return 0",
    "  total = count(left half) + count(right half)",
    "  merge the halves; each time an item from the right goes first:",
    "    total += items still waiting on the left",
    "  return total",
  ],
  fields: [{ name: "list", label: "List", type: "text", hint: "Whole numbers, separated by spaces." }],
  presets: [
    { label: "A mixed list", raw: { list: "2 4 1 3 5" } },
    { label: "Backwards", raw: { list: "6 5 4 3 2 1" } },
    { label: "With equal numbers", raw: { list: "3 1 3 1" } },
    { label: "Already sorted", raw: { list: "1 2 3 4" } },
  ],
  parseInput(raw) {
    const a = Parse.numbers(raw.list, { min: 2, max: 50, lo: -99, hi: 999 });
    return a.error ? { ok: false, error: a.error } : { ok: true, input: { list: a.value } };
  },
  generateSteps({ list }) {
    const A = list.map((v, id) => ({ v, id }));
    let range = null;
    let L = [];
    let R = [];
    let out = [];
    let total = 0;
    let pick = null;
    let over = [];
    const { steps, say } = Track(() => ({ A, range, L, R, out, total, pick, over }));
    say(
      "Count the pairs where a larger number comes first. Checking every pair is slow. Mergesort can count many at once."
    );
    const go = (lo, hi) => {
      if (hi - lo < 2) return;
      const mid = lo + ((hi - lo) >> 1);
      go(lo, mid);
      go(mid, hi);
      range = [lo, hi];
      L = A.slice(lo, mid);
      R = A.slice(mid, hi);
      out = [];
      pick = null;
      over = [];
      say(
        `Merge ${Draw.some(
          L.map((x) => x.v),
          6
        )} with ${Draw.some(
          R.map((x) => x.v),
          6
        )}. Both halves are sorted already.`,
        {},
        4
      );
      while (L.length || R.length) {
        if (!R.length || (L.length && L[0].v <= R[0].v)) {
          const x = L[0];
          pick = x.id;
          over = [];
          L.shift();
          out.push(x);
          say(
            R.length
              ? `${x.v} is on the left and not larger than ${R[0].v}, so it goes first. Nothing to count.`
              : `The right side is empty, so ${x.v} goes next. Nothing to count.`,
            {},
            4
          );
        } else {
          const x = R[0];
          const k = L.length;
          pick = x.id;
          over = L.map((y) => y.id);
          R.shift();
          out.push(x);
          total += k;
          say(
            k
              ? `${x.v} comes from the right and goes ahead of ${Draw.some(
                  L.map((y) => y.v)
                )}. That is ${k} inversion${k > 1 ? "s" : ""} at once.`
              : `The left side is empty, so ${x.v} goes next. Nothing to count.`,
            {},
            k ? 5 : 4
          );
        }
      }
      A.splice(lo, hi - lo, ...out);
      pick = null;
      over = [];
    };
    go(0, A.length);
    range = null;
    const most = (list.length * (list.length - 1)) / 2;
    L = R = out = [];
    say(
      `${total} inversion${total === 1 ? "" : "s"}, out of ${most} possible pairs.${
        total === 0
          ? " The list was sorted."
          : total === most
          ? " Every single pair was the wrong way round."
          : ""
      }`,
      {},
      6
    );
    return steps;
  },
}))());
