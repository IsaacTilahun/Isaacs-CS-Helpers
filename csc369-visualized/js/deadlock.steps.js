/* Threads take locks one at a time, in turns. A cycle of waiting is deadlock. */
const Deadlock = (VISUALIZATIONS.Deadlock = (() => {
  const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  return {
    id: "deadlock",
    fields: [{ name: "plan", label: "Locks each thread takes, in order", type: "lines", rows: 5, hint: "One thread per line, such as T1: A B. Up to 5 threads and 5 locks." }],
    presets: [
      { label: "Opposite order", raw: { plan: "T1: A B\nT2: B A" } },
      { label: "Same order", raw: { plan: "T1: A B\nT2: A B" } },
      { label: "Four in a circle", raw: { plan: "T1: A B\nT2: B C\nT3: C D\nT4: D A" } },
      { label: "Circle, one swapped", raw: { plan: "T1: A B\nT2: B C\nT3: C D\nT4: A D" } },
    ],
    parseInput(raw) {
      const threads = [];
      for (const line of String(raw.plan ?? "").split("\n").map((l) => l.trim()).filter(Boolean)) {
        const m = line.match(/^(\w{1,3})\s*:\s*([A-Za-z](?:[\s,]+[A-Za-z])*)$/);
        if (!m) return { ok: false, error: `Cannot read "${line.slice(0, 20)}". Write it like T1: A B.` };
        const locks = m[2].toUpperCase().split(/[\s,]+/);
        if (new Set(locks).size < locks.length) return { ok: false, error: `${m[1]} takes the same lock twice.` };
        if (threads.some((t) => t.name === m[1])) return { ok: false, error: `${m[1]} appears twice.` };
        threads.push({ name: m[1], locks });
      }
      const count = new Set(threads.flatMap((t) => t.locks)).size;
      if (threads.length < 2 || threads.length > 5 || count > 5) return { ok: false, error: "Use 2 to 5 threads and at most 5 locks." };
      const order = String(raw.order ?? "").split(/\s+/).filter(Boolean);
      return { ok: true, input: { threads, order: order.filter((n) => threads.some((t) => t.name === n)), open: raw.open === "yes" } };
    },
    generateSteps({ threads, order = [], open = false }) {
      const locks = [...new Set(threads.flatMap((t) => t.locks))];
      const got = Object.fromEntries(threads.map((t) => [t.name, 0]));
      const holder = Object.fromEntries(locks.map((l) => [l, null]));
      const waits = {}, finished = [];
      let now = null, lock = null, cycle = null;
      const { steps, say } = Track(() => ({ threads, locks, holder, waits, finished, now, lock, cycle }));
      say("Threads take turns. Each needs all of its locks before it can work and let go of them.");
      const findCycle = (from) => {
        const path = [from];
        for (let t = holder[waits[from]]; t && waits[t]; t = holder[waits[t]]) {
          if (t === from) return path;
          if (path.includes(t)) return null;
          path.push(t);
        }
        return null;
      };
      const turn = (t) => {
          if (finished.includes(t.name) || cycle) return;
          now = t.name;
          lock = t.locks[got[t.name]];
          if (holder[lock]) {
            if (waits[t.name]) return;
            waits[t.name] = lock;
            cycle = findCycle(t.name);
            say(`${t.name} wants ${lock}, but ${holder[lock]} has it. ${t.name} waits.`, { cycle: null });
            return;
          }
          delete waits[t.name];
          holder[lock] = t.name;
          got[t.name]++;
          say(`${t.name} takes ${lock}.`);
          if (got[t.name] === t.locks.length) {
            for (const l of t.locks) holder[l] = null;
            finished.push(t.name);
            lock = null;
            say(`${t.name} has everything it needs. It works, then releases ${and(t.locks)}.`);
          }
      };
      for (const n of order) turn(threads.find((t) => t.name === n));
      // An open run stops here and waits for the next choice.
      if (open && !cycle && finished.length < threads.length) return steps;
      while (finished.length < threads.length && !cycle) threads.forEach(turn);
      now = lock = null;
      say(cycle ? `Deadlock. Follow the arrows: ${[...cycle, cycle[0]].join(" waits for ")}. None of them can ever move.` : "Everyone finished. The arrows never formed a cycle.");
      return steps;
    },
  };
})());
