/* Append n items to an array that has to move when it is full. */
const DynamicArray = (VISUALIZATIONS.DynamicArray = (() => {
  const GROW = {
    double: ["Double it", (c) => c * 2],
    two: ["Add 2 slots", (c) => c + 2],
    one: ["Add 1 slot", (c) => c + 1],
  };
  return {
    colours: { active: "Written in this step", done: "Written earlier" },
    GROW,
    fields: [
      { name: "n", label: "Items to append", type: "text", numeric: true, hint: "1 to 200." },
      {
        name: "rule",
        label: "When the array is full",
        type: "select",
        options: Object.entries(GROW).map(([k, v]) => [k, v[0]]),
      },
    ],
    presets: [
      { label: "Double the size", raw: { n: "17", rule: "double" } },
      { label: "Add 2 slots", raw: { n: "17", rule: "two" } },
      { label: "Add 1 slot", raw: { n: "17", rule: "one" } },
    ],
    parseInput(raw) {
      const n = Parse.whole(raw.n, { name: "The number of items", lo: 1, hi: 200 });
      return n.error ? { ok: false, error: n.error } : { ok: true, input: { n: n.value, rule: raw.rule } };
    },
    generateSteps({ n, rule }) {
      let cap = 1;
      let len = 0;
      let old = null;
      let total = 0;
      const costs = [];
      const { steps, say } = Track(() => ({ n, cap, len, old, total, costs }));
      say("Start with room for one item. Appending writes 1 item, unless the array is full.");
      for (let i = 1; i <= n; i++) {
        old = null;
        let cost = 1;
        if (len === cap) {
          old = cap;
          cap = GROW[rule][1](cap);
          cost += len;
          total += len;
          costs.push(len);
          say(
            `Full. Make a new array with ${cap} slots and copy all ${len} item${len > 1 ? "s" : ""} over.`,
            { copying: true }
          );
          costs.pop();
        }
        len++;
        total++;
        costs.push(cost);
        say(
          cost > 1
            ? `Then write item ${i}. This append cost ${cost} in total.`
            : `There is room. Write item ${i}. Cost 1.`
        );
      }
      old = null;
      const avg = Math.round((total / n) * 100) / 100;
      say(
        rule === "double"
          ? `${n} appends cost ${total} writes, about ${avg} each. A tall bar is twice as tall as the last, but comes half as often.`
          : `${n} appends cost ${total} writes, about ${avg} each. With more items this average keeps growing.`,
        { finished: true }
      );
      return steps;
    },
  };
})());
