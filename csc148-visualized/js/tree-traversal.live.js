/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
TreeTraversal.live = (() => {
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const text = (slots) => {
    const a = slots.slice();
    while (a.length && !a.at(-1)) a.pop();
    return a.map((x) => x || "-").join(" ");
  };
  const grow = (slots, i) => {
    const at = [2 * i + 1, 2 * i + 2].find((j) => j < 1023 && !slots[j]);
    if (at === undefined)
      return 2 * i + 1 > 1022 ? "The tree can be ten levels deep." : `${slots[i]} already has two children.`;
    const a = Array.from({ length: 1023 }, (_, j) => slots[j] || null);
    a[at] = ["", "1", "2", "3", "4"]
      .flatMap((n) => [...LETTERS].map((c) => c + n))
      .find((c) => !a.includes(c));
    return a;
  };
  return {
    picks: ["order"],
    buttons: [
      {
        t: "Random tree",
        then: "start",
        do: (raw) => {
          let a = ["A"];
          while (a.filter(Boolean).length < 8) {
            const next = grow(a, Live.one(a.map((x, i) => (x ? i : -1)).filter((i) => i >= 0)));
            if (typeof next !== "string") a = next;
          }
          return { ...raw, tree: text(a) };
        },
      },
    ],
    hits: [
      {
        on: /^n(\d+)$/,
        says: "Add a child here",
        then: "first",
        do: (raw, ctx) => {
          const a = grow(ctx.s.slots, +ctx.m[1]);
          return typeof a === "string" ? a : { ...raw, tree: text(a) };
        },
      },
    ],
    tip: "Click a node to give it a child.",
  };
})();
