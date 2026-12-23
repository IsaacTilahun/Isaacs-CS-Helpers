/* Five page replacement policies on one stream of page requests. */
const PageReplacement = (VISUALIZATIONS.PageReplacement = (() => {
  const POLICIES = { fifo: "FIFO", lru: "LRU", clock: "Clock", arc: "ARC", opt: "Optimal" };
  const REASON = {
    fifo: (p) => `Page ${p} was loaded first, so it goes.`,
    lru: (p) => `Page ${p} was used longest ago, so it goes.`,
    opt: (p, next) => (next === Infinity ? `Page ${p} is never needed again, so it goes.` : `Page ${p} is needed furthest in the future, so it goes.`),
  };
  const nextUse = (refs, page, after) => {
    const i = refs.indexOf(page, after);
    return i < 0 ? Infinity : i;
  };

  /* FIFO, LRU, Clock and Optimal share one table of frames. */
  const runFrames = (policy, refs, size) => {
    const frames = Array(size).fill(null), results = [];
    let hand = 0, now = -1, faults = 0, victim = null, phase = "start";
    const { steps, say } = Track(() => ({ policy, refs, size, frames: frames.map((f) => f && { ...f, next: nextUse(refs, f.page, now + 1) }), hand, now, results, faults, victim, phase }));
    say(`Memory has ${size} frames, all empty. Each request needs its page in one of them.`);
    refs.forEach((page, t) => {
      now = t;
      victim = null;
      let i = frames.findIndex((f) => f && f.page === page);
      if (i >= 0) {
        frames[i].used = t;
        frames[i].bit = 1;
        results.push("hit");
        phase = "hit";
        victim = i;
        return say(`Page ${page} is already in memory. Hit.`);
      }
      results.push("fault");
      faults++;
      i = frames.indexOf(null);
      if (i < 0) {
        phase = "evict";
        if (policy === "clock") {
          while (frames[hand].bit) {
            victim = hand;
            say(`Fault on page ${page}. The hand is at page ${frames[hand].page}. Its bit is 1, so it gets a second chance: clear the bit and move on.`, { sweep: true });
            frames[hand].bit = 0;
            hand = (hand + 1) % size;
          }
          i = hand;
          victim = i;
          say(`The hand is at page ${frames[i].page}. Its bit is 0, so it goes.`);
          hand = (hand + 1) % size;
        } else {
          const rank = (f) => (policy === "fifo" ? f.loaded : policy === "lru" ? f.used : -nextUse(refs, f.page, t + 1));
          i = frames.reduce((b, f, j) => (rank(f) < rank(frames[b]) ? j : b), 0);
          victim = i;
          say(`Fault on page ${page}, and memory is full. ${REASON[policy](frames[i].page, nextUse(refs, frames[i].page, t + 1))}`);
        }
      } else if (policy === "clock") hand = (i + 1) % size;
      const free = frames[i] === null;
      frames[i] = { page, loaded: t, used: t, bit: 1 };
      victim = i;
      phase = "load";
      say(free ? `Page ${page} is not in memory. Fault. Load it into a free frame.` : `Load page ${page} in its place.`);
    });
    return { steps, say, faults, end: () => { phase = "end"; victim = null; } };
  };

  /* ARC, after Megiddo and Modha (2003). Lists are oldest first.
     t1, t2: in memory, seen once or more often. b1, b2: evicted, number only. */
  const runArc = (refs, c) => {
    const L = { t1: [], t2: [], b1: [], b2: [] }, results = [];
    let p = 0, now = -1, faults = 0, hot = null, phase = "start";
    const { steps, say } = Track(() => ({ policy: "arc", refs, size: c, lists: L, target: p, hot, now, results, faults, phase }));
    const drop = (list, x) => L[list].splice(L[list].indexOf(x), 1);
    const replace = (inB2) => {
      const top = L.t1.length && (L.t1.length > p || (inB2 && L.t1.length === p));
      const [from, to] = top ? ["t1", "b1"] : ["t2", "b2"];
      hot = L[from][0];
      phase = "evict";
      say(`Memory is full. The top row has ${L.t1.length} and its target is ${show(p)}, so evict the oldest page of the ${top ? "top" : "bottom"} row: ${hot}.`);
      L[to].push(L[from].shift());
    };
    const show = (v) => String(Math.round(v * 10) / 10);
    say(`ARC keeps two rows: pages seen once, and pages seen again. It also remembers the numbers of pages it just evicted.`);
    refs.forEach((x, t) => {
      now = t;
      hot = x;
      const home = ["t1", "t2", "b1", "b2"].find((l) => L[l].includes(x));
      if (home === "t1" || home === "t2") {
        results.push("hit");
        phase = "hit";
        drop(home, x);
        L.t2.push(x);
        return say(home === "t1" ? `Page ${x} is in memory. Hit. It has been seen twice now, so it moves to the bottom row.` : `Page ${x} is in memory. Hit. It becomes the newest in the bottom row.`);
      }
      results.push("fault");
      faults++;
      if (home) {
        const top = home === "b1", mine = L[home].length, other = L[top ? "b2" : "b1"].length;
        const by = Math.max(1, other / mine);
        p = top ? Math.min(c, p + by) : Math.max(0, p - by);
        phase = "ghost";
        say(`Fault, but page ${x} was evicted from the ${top ? "top" : "bottom"} row only recently. That row was too small, so the top row's target becomes ${show(p)}.`);
        replace(!top);
        drop(home, x);
        L.t2.push(x);
        hot = x;
        phase = "load";
        return say(`Load page ${x} into the bottom row, because it has been seen before.`);
      }
      const l1 = L.t1.length + L.b1.length, all = l1 + L.t2.length + L.b2.length;
      if (l1 === c && L.t1.length === c) {
        hot = L.t1[0];
        phase = "evict";
        say(`Fault on page ${x}. The top row fills all of memory, so evict its oldest page, ${hot}.`);
        L.t1.shift();
      } else if (all >= c) {
        if (l1 === c) L.b1.shift();
        else if (all === 2 * c) L.b2.shift();
        replace(false);
      }
      L.t1.push(x);
      hot = x;
      phase = "load";
      say(`Page ${x} is new. Fault. Load it into the top row.`);
    });
    return { steps, say, faults, end: () => { phase = "end"; hot = null; } };
  };

  const run = (policy, refs, size) => (policy === "arc" ? runArc(refs, size) : runFrames(policy, refs, size));

  const stream = "1 2 3 4 1 2 5 1 2 3 4 5";
  return {
    id: "page-replacement",
    POLICIES,
    fields: [
      { name: "refs", label: "Page requests", type: "text", hint: "3 to 16 page numbers from 0 to 9." },
      { name: "frames", label: "Frames of memory", type: "text", numeric: true, hint: "2 to 5." },
      { name: "policy", label: "Policy", type: "select", options: Object.entries(POLICIES) },
    ],
    presets: [
      { label: "FIFO", raw: { refs: stream, frames: "3", policy: "fifo" } },
      { label: "FIFO, one more frame", raw: { refs: stream, frames: "4", policy: "fifo" } },
      { label: "LRU", raw: { refs: "1 2 3 1 4 1 2 5 1 3", frames: "3", policy: "lru" } },
      { label: "Clock", raw: { refs: "1 2 3 1 4 1 2 5 1 3", frames: "3", policy: "clock" } },
      { label: "ARC", raw: { refs: "1 2 1 2 3 4 5 6 1 2 3 5 1", frames: "4", policy: "arc" } },
      { label: "Optimal", raw: { refs: "1 2 3 1 4 1 2 5 1 3", frames: "3", policy: "opt" } },
    ],
    parseInput(raw) {
      const refs = Parse.numbers(raw.refs, { name: "page numbers", min: 3, max: 16, hi: 9 });
      if (refs.error) return { ok: false, error: refs.error };
      const size = Parse.whole(raw.frames, { name: "Frames", lo: 2, hi: 5 });
      if (size.error) return { ok: false, error: size.error };
      return { ok: true, input: { refs: refs.value, size: size.value, policy: raw.policy } };
    },
    faults: (policy, refs, size) => run(policy, refs, size).faults,
    generateSteps({ refs, size, policy }) {
      const r = run(policy, refs, size);
      const compare = Object.keys(POLICIES).map((k) => ({ policy: k, faults: run(k, refs, size).faults }));
      const least = Math.min(...compare.map((c) => c.faults));
      r.end();
      r.say(`${POLICIES[policy]} had ${r.faults} faults. ${r.faults === least ? "Nothing does better on these requests." : `Optimal needs only ${least}, but it has to know the future.`}`, { compare });
      return r.steps;
    },
  };
})());
