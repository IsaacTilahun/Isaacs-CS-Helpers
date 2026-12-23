/* The same operations on a stack and on a queue, side by side. */
const StacksQueues = (VISUALIZATIONS.StacksQueues = (() => ({
  id: "stacks-queues",
  fields: [{ name: "ops", label: "Operations", type: "text", hint: "Letters or numbers to add, and - to remove. Up to 16." }],
  presets: [
    { label: "Add three, remove three", raw: { ops: "A B C - - -" } },
    { label: "Mixed", raw: { ops: "A B - C D - - E" } },
    { label: "Removing too often", raw: { ops: "A - - B" } },
  ],
  parseInput(raw) {
    const ops = String(raw.ops ?? "").replace(/\u2212/g, "-").trim().split(/[\s,]+/).filter(Boolean);
    const odd = ops.find((o) => !/^(-|[A-Za-z0-9]{1,3})$/.test(o));
    if (odd) return { ok: false, error: `Cannot read "${odd.slice(0, 12)}". Use up to 3 letters or digits, or - to remove.` };
    return ops.length && ops.length <= 16 ? { ok: true, input: { ops } } : { ok: false, error: "Enter 1 to 16 operations." };
  },
  generateSteps({ ops }) {
    const stack = [], queue = [], outS = [], outQ = [];
    let i = -1, id = 0, hot = null, took = null, fail = false;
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
        return say(`Add ${op} to both. It goes on top of the stack, and to the back of the queue.`);
      }
      if (!stack.length) {
        fail = true;
        return say("Remove, but both are empty. In Python this would be an error, so check first.");
      }
      took = [stack.at(-1).id, queue[0].id];
      const [a, b] = [stack.at(-1), queue[0]];
      say(a === b ? `Remove. Only ${a.t} is left, so both give the same one.` : `Remove. The stack gives ${a.t}, the newest. The queue gives ${b.t}, the oldest.`);
      outS.push(stack.pop());
      outQ.push(queue.shift());
      took = null;
    });
    i = ops.length;
    hot = null;
    fail = false;
    const show = (o) => o.map((x) => x.t).join(", ") || "nothing";
    say(`Out of the stack: ${show(outS)}. Out of the queue: ${show(outQ)}.`);
    return steps;
  },
}))());
