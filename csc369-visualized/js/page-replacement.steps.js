/* Five page replacement policies on one stream of page requests. */
const PageReplacement = (VISUALIZATIONS.PageReplacement = (() => {
  const POLICIES = { fifo: "FIFO", lru: "LRU", clock: "Clock", arc: "ARC", opt: "Optimal" };
  const REASON = {
    fifo: (p) => `Page ${p} was loaded first, so it goes.`,
    lru: (p) => `Page ${p} was used longest ago, so it goes.`,
    opt: (p, next) =>
      next === Infinity
        ? `Page ${p} is never needed again, so it goes.`
        : `Page ${p} is needed furthest in the future, so it goes.`,
  };
  const BLANK = "Memory is empty. Click a page number to request it.";
  const nextUse = (refs, page, after) => {
    const i = refs.indexOf(page, after);
    return i < 0 ? Infinity : i;
  };

  /* FIFO, LRU, Clock and Optimal share one table of frames. */
  const runFrames = (policy, refs, size) => {
    const frames = Array(size).fill(null);
    const results = [];
    let hand = 0;
    let now = -1;
    let faults = 0;
    let victim = null;
    let phase = "start";
    const { steps, say } = Track(() => ({
      policy,
      refs,
      size,
      frames: frames.map((f) => f && { ...f, next: nextUse(refs, f.page, now + 1) }),
      hand,
      now,
      results,
      faults,
      victim,
      phase,
    }));
    say(
      refs.length
        ? `Memory has ${size} frames, all empty. Each request needs its page in one of them.`
        : BLANK
    );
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
            frames[hand].bit = 0;
            say(
              `Fault on page ${page}. The hand is at page ${frames[hand].page}. Its bit is 1, so it gets a second chance: clear the bit and move on.`,
              { sweep: true }
            );
            hand = (hand + 1) % size;
          }
          i = hand;
          victim = i;
          say(`Fault on page ${page}. The hand is at page ${frames[i].page}. Its bit is 0, so it goes.`);
          hand = (hand + 1) % size;
        } else {
          const rank = (f) =>
            policy === "fifo" ? f.loaded : policy === "lru" ? f.used : -nextUse(refs, f.page, t + 1);
          i = frames.reduce((b, f, j) => (rank(f) < rank(frames[b]) ? j : b), 0);
          victim = i;
          say(
            `Fault on page ${page}, and memory is full. ${REASON[policy](
              frames[i].page,
              nextUse(refs, frames[i].page, t + 1)
            )}`
          );
        }
      } else if (policy === "clock") hand = (i + 1) % size;
      const free = frames[i] === null;
      frames[i] = { page, loaded: t, used: t, bit: 1 };
      victim = i;
      phase = "load";
      say(
        free
          ? `Page ${page} is not in memory. Fault. Load it into a free frame.`
          : `Load page ${page} in its place.`
      );
    });
    return {
      steps,
      say,
      faults,
      results,
      end: () => {
        phase = "end";
        victim = null;
      },
    };
  };

  /* ARC, after Megiddo and Modha (2003). Lists are
     oldest first. T1, T2: in memory, seen once or more often. B1, B2: page
     numbers of what T1 and T2 lately gave up. p is the target size of T1. */
  const runArc = (refs, c) => {
    const L = { t1: [], t2: [], b1: [], b2: [] };
    const results = [];
    let p = 0;
    let now = -1;
    let faults = 0;
    let hot = null;
    let phase = "start";
    const { steps, say } = Track(() => ({
      policy: "arc",
      refs,
      size: c,
      lists: L,
      target: p,
      hot,
      now,
      results,
      faults,
      phase,
    }));
    const drop = (list, x) => L[list].splice(L[list].indexOf(x), 1);
    const show = (v) => String(Math.round(v * 10) / 10);
    const replace = (inB2, first = "") => {
      const n = L.t1.length;
      const top = n && (n > p || (inB2 && n === p));
      const [from, to] = top ? ["t1", "b1"] : ["t2", "b2"];
      hot = L[from][0];
      phase = "evict";
      const why = top ? (n > p ? "more than" : "exactly") : "not more than";
      say(
        `${first}Memory is full. T1 holds ${n}, ${why} its target p = ${show(
          p
        )}, so ${from.toUpperCase()} gives up its oldest page, ${hot}. ${to.toUpperCase()} remembers the number.`
      );
      L[to].push(L[from].shift());
    };
    say(
      refs.length
        ? "T1 holds pages seen once, T2 pages seen again. B1 and B2 only remember the numbers of pages that were evicted."
        : BLANK
    );
    refs.forEach((x, t) => {
      now = t;
      hot = x;
      const home = ["t1", "t2", "b1", "b2"].find((l) => L[l].includes(x));
      if (home === "t1" || home === "t2") {
        results.push("hit");
        phase = "hit";
        drop(home, x);
        L.t2.push(x);
        return say(
          `Page ${x} is in ${home.toUpperCase()}, so it is a hit. ${
            home === "t1"
              ? "It has now been seen twice and moves to the front of T2."
              : "It moves to the front of T2."
          }`
        );
      }
      results.push("fault");
      faults++;
      if (home) {
        const top = home === "b1";
        const mine = L[home].length;
        const other = L[top ? "b2" : "b1"].length;
        const by = Math.max(1, other / mine);
        const old = p;
        p = top ? Math.min(c, p + by) : Math.max(0, p - by);
        phase = "ghost";
        say(
          `Fault, but ${home.toUpperCase()} remembers page ${x}: ${top ? "T1" : "T2"} gave it up too soon. ${
            p === old
              ? `The target p stays at ${show(p)}.`
              : `${p > old ? "Raise" : "Lower"} the target p to ${show(p)}.`
          }`
        );
        replace(!top);
        drop(home, x);
        L.t2.push(x);
        hot = x;
        phase = "load";
        return say(`Load page ${x} at the front of T2, because it has been seen before.`);
      }
      const l1 = L.t1.length + L.b1.length;
      const all = l1 + L.t2.length + L.b2.length;
      if (l1 === c && L.t1.length === c) {
        hot = L.t1[0];
        phase = "evict";
        say(
          `Page ${x} is new, a fault. T1 fills all of memory, so its oldest page, ${hot}, goes and is not remembered.`
        );
        L.t1.shift();
      } else if (all >= c) {
        if (l1 === c) L.b1.shift();
        else if (all === 2 * c) L.b2.shift();
        replace(false, `Page ${x} is new, a fault. `);
      }
      L.t1.push(x);
      hot = x;
      phase = "load";
      say(
        all >= c
          ? `Load page ${x} at the front of T1.`
          : `Page ${x} is new, a fault. Load it at the front of T1.`
      );
    });
    return {
      steps,
      say,
      faults,
      results,
      end: () => {
        phase = "end";
        hot = null;
      },
    };
  };

  const run = (policy, refs, size) => (policy === "arc" ? runArc(refs, size) : runFrames(policy, refs, size));

  // Optimal 6 faults, ARC 7, LRU 8, Clock 9, FIFO 10, and every ARC case comes up.
  const stream = "1 2 2 3 4 1 5 5 1 4 2 3 2 5 4 5";
  const belady = "1 2 3 4 1 2 5 1 2 3 4 5";
  return {
    colours: {
      active: "The chosen policy, and what just changed",
      done: "In memory, or used recently",
      error: "Being thrown out",
      b: "ARC: seen more than once",
      bsoft: "ARC: recently thrown out",
    },
    POLICIES,
    fields: [
      { name: "refs", label: "Page requests", type: "text", hint: "Page numbers from 0 to 99." },
      { name: "policy", label: "Policy", type: "select", options: Object.entries(POLICIES) },
      { name: "frames", label: "Frames, 2 to 10", type: "text", numeric: true },
    ],
    presets: [
      ...["fifo", "lru", "clock", "arc", "opt"].map((policy) => ({
        label: POLICIES[policy],
        raw: { refs: stream, frames: "4", policy },
      })),
      { label: "Belady: 3 frames", raw: { refs: belady, frames: "3", policy: "fifo" } },
      { label: "Belady: 4 frames", raw: { refs: belady, frames: "4", policy: "fifo" } },
      { label: "Blank", raw: { refs: "", frames: "3", policy: "lru" } },
    ],
    parseInput(raw) {
      const refs = Parse.numbers(raw.refs, { name: "page numbers", min: 0, max: 200, hi: 99 });
      if (refs.error) return { ok: false, error: refs.error };
      const size = Parse.whole(raw.frames, { name: "Frames", lo: 2, hi: 10 });
      if (size.error) return { ok: false, error: size.error };
      return { ok: true, input: { refs: refs.value, size: size.value, policy: raw.policy } };
    },
    faults: (policy, refs, size) => run(policy, refs, size).faults,
    /* Same requests and memory, another policy: stay at the same request. */
    resume(was, steps) {
      const now = steps[0].state;
      if (was.now < 0 || was.size !== now.size || String(was.refs) !== String(now.refs)) return 0;
      if (was.phase === "end") return steps.length - 1;
      return steps.findLastIndex((s) => s.state.now === was.now && s.state.phase !== "end");
    },
    generateSteps({ refs, size, policy }) {
      const r = run(policy, refs, size);
      const all = Object.fromEntries(Object.keys(POLICIES).map((k) => [k, run(k, refs, size).results]));
      const count = (k) => all[k].filter((x) => x === "fault").length;
      const least = count("opt");
      const s = r.faults === 1 ? "" : "s";
      r.end();
      const smaller = policy === "fifo" && size > 1 ? run("fifo", refs, size - 1).faults : Infinity;
      if (!refs.length) r.say("Every first use of a page is a fault, whatever the policy.");
      else if (smaller < r.faults)
        r.say(
          `${r.faults} faults with ${size} frames, but only ${smaller} with ${
            size - 1
          } on the same requests. More memory made FIFO worse. This is Belady's anomaly.`
        );
      else
        r.say(
          `${POLICIES[policy]} had ${r.faults} fault${s}. ${
            r.faults === least
              ? "Nothing does better on these requests."
              : `Optimal needs only ${least}, but it has to know the future.`
          }`
        );
      r.steps.forEach((x) => (x.state.all = all));
      return r.steps;
    },
  };
})());
