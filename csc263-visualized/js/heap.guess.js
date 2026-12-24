/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Heap.guess = (s, n, { next }) => {
  const at = (i) => n.A[i - 1].v;
  const climbs = next.caption.match(/^Its parent, at position (?:\d+ \/\/ 2 = )?(\d+)/);
  if (climbs) {
    const [i] = n.hot;
    const parent = +climbs[1];
    return {
      ask: `${at(i)} is at position ${i}. Where is its parent?`,
      options: Live.choices(
        parent,
        [parent + 1, parent - 1, i - 1].filter((v) => v > 0)
      ),
      right: parent,
      why: `${i} divided by 2, rounded down.`,
    };
  }
  if (n.hot.length === 2 && !n.swapped && /larger child/.test(next.caption)) {
    const [i, child] = n.hot;
    const children = [2 * i, 2 * i + 1].filter((j) => j <= n.A.length).map(at);
    if (children.length < 2) return null;
    return {
      ask: `${at(i)} is out of order in this max-heap. Which child should it swap with?`,
      options: children,
      right: at(child),
    };
  }
  if (n.out !== null && s.out === null)
    return {
      ask: `${n.out} leaves the top. Which item fills the hole?`,
      options: Live.choices(
        at(1),
        [s.A[1]?.v, s.A[2]?.v].filter((v) => v !== undefined)
      ),
      right: at(1),
      why: "Taking the last item keeps the shape right.",
    };
  return null;
};
Heap.random = () => {
  const list = Live.distinct(8, 1, 60);
  const op = Live.one(["insert", "extract"]);
  return {
    list: list.sort((a, b) => b - a).join(" "),
    op,
    x: op === "insert" ? String(Live.int(20, 70)) : "",
  };
};
