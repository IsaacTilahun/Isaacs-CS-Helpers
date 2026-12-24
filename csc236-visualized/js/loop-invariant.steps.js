/* Run a loop and test its invariant before the loop and after every pass. */
const LoopInvariant = (VISUALIZATIONS.LoopInvariant = (() => {
  const larger = (x, old, v) => (v === old ? `best stays ${v}.` : `It is larger, so best becomes ${v}.`);
  /*
   * step works out the new value from the old one and the item x.
   * want is the right answer, worked out from the whole list.
   * look says in words what happened to x. Loops that add something every time leave it out.
   */
  const LOOPS = {
    sum: {
      name: "total",
      start: "total = 0",
      body: "total = total + A[i]",
      claim: "total is the sum of the first i items",
      init: () => 0,
      step: (v, x) => v + x,
      want: (a) => a.reduce((p, q) => p + q, 0),
    },
    max: {
      name: "best",
      start: "best = A[0]",
      body: "best = max(best, A[i])",
      claim: "best is the largest of the first i items",
      from: 1,
      init: (a) => a[0],
      step: Math.max,
      look: larger,
      want: (a) => Math.max(...a),
    },
    min: {
      name: "best",
      start: "best = A[0]",
      body: "best = min(best, A[i])",
      claim: "best is the smallest of the first i items",
      from: 1,
      init: (a) => a[0],
      step: Math.min,
      look: (x, old, v) => (v === old ? `best stays ${v}.` : `It is smaller, so best becomes ${v}.`),
      want: (a) => Math.min(...a),
    },
    evens: {
      name: "count",
      start: "count = 0",
      body: "if A[i] is even: count = count + 1",
      claim: "count is how many of the first i items are even",
      init: () => 0,
      step: (v, x) => (x % 2 ? v : v + 1),
      look: (x, old, v) => (x % 2 ? `It is odd, so count stays ${v}.` : `It is even, so count becomes ${v}.`),
      want: (a) => a.filter((x) => x % 2 === 0).length,
    },
    bug: {
      name: "best",
      start: "best = 0",
      body: "best = max(best, A[i])",
      claim: "best is the largest of the first i items",
      init: () => 0,
      step: Math.max,
      look: larger,
      want: (a) => Math.max(...a),
    },
  };
  return {
    colours: { active: "This pass", done: "Already handled, or the answer is right", error: "Wrong answer" },
    LOOPS,
    codeTitle: "Program",
    pseudocode: ({ loop }) => [
      LOOPS[loop].start,
      `i = ${LOOPS[loop].from || 0}`,
      "while i < len(A):",
      "    " + LOOPS[loop].body,
      "    i = i + 1",
      "return " + LOOPS[loop].name,
    ],
    fields: [
      { name: "list", label: "List A", type: "text", hint: "Whole numbers, separated by spaces." },
      {
        name: "loop",
        label: "Program",
        type: "select",
        options: [
          ["sum", "Sum"],
          ["max", "Largest"],
          ["min", "Smallest"],
          ["evens", "How many are even"],
          ["bug", "Largest, with a mistake"],
        ],
      },
    ],
    presets: [
      { label: "Sum", raw: { list: "4 7 1 6", loop: "sum" } },
      { label: "Largest", raw: { list: "3 8 5 9 2", loop: "max" } },
      { label: "Count the even ones", raw: { list: "4 7 1 6", loop: "evens" } },
      { label: "A bug", raw: { list: "-4 -2 -7", loop: "bug" } },
    ],
    parseInput(raw) {
      const a = Parse.numbers(raw.list, { min: 1, max: 100, lo: -99, hi: 999 });
      return a.error ? { ok: false, error: a.error } : { ok: true, input: { list: a.value, loop: raw.loop } };
    },
    generateSteps({ list, loop }) {
      const L = LOOPS[loop];
      let i = L.from || 0;
      let v = L.init(list);
      let when = "Before the loop";
      let ok = true;
      let failed = null;
      // With no items yet, the claim is about the starting value.
      const claim = () => v === (i ? L.want(list.slice(0, i)) : L.init(list));
      const { steps, say } = Track(() => ({
        list,
        loop,
        i,
        v,
        name: L.name,
        claim: L.claim,
        when,
        ok,
        done: false,
      }));
      const seen = () => (i === 1 ? "The first item gives" : `The first ${i} items give`);
      ok = claim();
      say(
        i
          ? `Before the loop, ${L.name} is ${v} and i is ${i}. The first item is ${list[0]}, so the claim is true.`
          : `Before the loop, i is 0, so nothing has been looked at. ${
              loop === "sum"
                ? "The sum of nothing is 0. The claim is true."
                : "There is nothing to get wrong yet."
            }`,
        {},
        1
      );
      let pass = 0;
      while (i < list.length) {
        const x = list[i];
        const old = v;
        pass++;
        v = L.step(v, x);
        when = `In the middle of pass ${pass}`;
        ok = claim();
        say(
          !L.look
            ? `Add ${x}. ${
                ok
                  ? "It is 0, so the claim is still true."
                  : "i has not moved yet, so right now the claim is false. That is allowed in the middle."
              }`
            : `Look at ${x}. ${L.look(x, old, v)}`,
          { mid: true },
          4
        );
        i++;
        when = `After pass ${pass}`;
        ok = claim();
        if (!ok && failed === null) failed = pass;
        say(
          ok && failed === null && i > 1
            ? `Move i to ${i}. ${L.name} was right for the first ${
                i - 1
              }, and ${x} has now been handled too. So it is right for the first ${i}: ${v}. True again.`
            : ok
            ? `Move i to ${i}. ${seen()} ${L.want(list.slice(0, i))}, and ${L.name} is ${v}. True again.`
            : `Move i to ${i}. ${seen()} ${L.want(list.slice(0, i))}, but ${
                L.name
              } is ${v}. The claim is broken.`,
          {},
          5
        );
      }
      when = "The loop ends";
      say(
        ok && failed === null
          ? `i is ${list.length}, so "the first i items" is the whole list. The claim now says that ${v} is the right answer.`
          : ok
          ? `The answer ${v} happens to be right, but the claim failed on the way, so this is not a proof.`
          : `The answer is ${v}, but it should be ${L.want(
              list
            )}. The first broken check, after pass ${failed}, shows where to look.`,
        { done: true },
        6
      );
      return steps;
    },
  };
})());
