/* The same operations on a stack and on a queue, side by side. */
const StacksQueues = (VISUALIZATIONS.StacksQueues = (() => ({
  colours: { active: "Being added", done: "Already ran", error: "Being removed" },
  fields: [
    { name: "ops", label: "Operations", type: "text", hint: "Letters or numbers to add, and - to remove." },
  ],
  presets: [
    { label: "Add three, remove three", raw: { ops: "A B C - - -" } },
    { label: "Mixed", raw: { ops: "A B - C D - - E" } },
    { label: "Removing too often", raw: { ops: "A - - B" } },
  ],
  parseInput(raw) {
    const ops = String(raw.ops ?? "")
      .replace(/\u2212/g, "-")
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);
    const odd = ops.find((o) => !/^(-|[A-Za-z0-9]{1,3})$/.test(o));
    if (odd)
      return {
        ok: false,
        error: `Cannot read "${odd.slice(0, 12)}". Use up to 3 letters or digits, or - to remove.`,
      };
    if (!ops.length) return { ok: false, error: "Enter at least one operation, such as A or -." };
    const over = Parse.over(ops.length, 200, "operations");
    return over ? { ok: false, error: over } : { ok: true, input: { ops } };
  },
  generateSteps({ ops }) {
    const stack = [];
    const queue = [];
    const outS = [];
    const outQ = [];
    let i = -1;
    let id = 0;
    let hot = null;
    let took = null;
    let fail = false;
    const { steps, say } = Track(() => ({ ops, i, stack, queue, outS, outQ, hot, took, fail }));
    say("Both get the same items in the same order. The difference is which one comes out.");
    ops.forEach((op, j) => {
      i = j;
      took = null;
      fail = false;
      hot = null;
      if (op !== "-") {
        const x = { id: ++id, t: op };
        stack.push(x);
        queue.push(x);
        hot = x.id;
        return say(
          `Add ${op} to both: push it on top of the stack, and enqueue it at the back of the queue.`
        );
      }
      if (!stack.length) {
        fail = true;
        return say("Remove, but both are empty. In Python this would be an error, so check first.");
      }
      took = [stack.at(-1).id, queue[0].id];
      const [a, b] = [stack.at(-1), queue[0]];
      say(
        a === b && stack.length === 1
          ? `Remove. Only ${a.t} is left, so both give the same one.`
          : a === b
          ? `Remove. The stack gives ${a.t}, its newest. The queue gives ${b.t}, its oldest. This time they happen to be the same item.`
          : stack.length === 1
          ? `Remove. Each has one item left. ${a.t} went in earlier, so it leaves the stack last. ${b.t} went in later, so it leaves the queue last.`
          : `Remove. The stack gives ${a.t}, the newest. The queue gives ${b.t}, the oldest.`
      );
      outS.push(stack.pop());
      outQ.push(queue.shift());
      took = null;
    });
    i = ops.length;
    hot = null;
    fail = false;
    const show = (o) =>
      Draw.some(
        o.map((x) => x.t),
        8
      ) || "nothing";
    say(`Out of the stack: ${show(outS)}. Out of the queue: ${show(outQ)}.`);
    return steps;
  },
}))());
