/* Producer and consumer sharing a small buffer, guarded by three semaphores. */
const BoundedBuffer = (VISUALIZATIONS.BoundedBuffer = (() => {
  const program = (who, swapped) => {
    const [first, last] = who === "P" ? ["empty", "full"] : ["full", "empty"];
    const waits = [`wait(${first})`, "wait(mutex)"];
    if (swapped) waits.reverse();
    return [...waits, who === "P" ? "put item" : "take item", "post(mutex)", `post(${last})`];
  };
  const NAME = { P: "producer", C: "consumer" };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  return {
    colours: { active: "Running now", done: "Items in the buffer", error: "Asleep, waiting" },
    fields: [
      {
        name: "order",
        label: "Who runs at each step",
        type: "text",
        hint: "P for the producer, C for the consumer.",
      },
      { name: "size", label: "Places in the buffer", type: "text", numeric: true, hint: "1 to 8." },
      {
        name: "swap",
        label: "Order of the waits",
        type: "select",
        options: [
          ["no", "Semaphore, then lock"],
          ["yes", "Lock, then semaphore"],
        ],
      },
    ],
    presets: [
      { label: "One item", raw: { order: "PPPPPCCCCC", size: "3", swap: "no" } },
      { label: "Consumer comes first", raw: { order: "CPPPPPCCCCC", size: "3", swap: "no" } },
      { label: "Buffer is full", raw: { order: "PPPPPPCCCCCPPPPP", size: "1", swap: "no" } },
      { label: "Lock taken first", raw: { order: "CCP", size: "3", swap: "yes" } },
    ],
    parseInput(raw) {
      const order = String(raw.order ?? "")
        .toUpperCase()
        .replace(/[\s,]/g, "");
      if (!/^[PC]+$/.test(order)) return { ok: false, error: "Use at least one letter, each P or C." };
      if (order.length > 200) return { ok: false, error: Parse.over(order.length, 200, "letters") };
      const size = Parse.whole(raw.size, { name: "The buffer", lo: 1, hi: 8 });
      return size.error
        ? { ok: false, error: size.error }
        : {
            ok: true,
            input: { order, size: size.value, swapped: raw.swap === "yes", open: raw.open === "yes" },
          };
    },
    generateSteps({ order, size, swapped, open }) {
      const code = { P: program("P", swapped), C: program("C", swapped) };
      const th = { P: { pc: 0, asleep: null }, C: { pc: 0, asleep: null } };
      const sem = { empty: size, mutex: 1, full: 0 };
      const buffer = [];
      let made = 0;
      let taken = 0;
      let now = null;
      let ran = null;
      let touched = null;
      const { steps, say } = Track(() => ({ code, th, sem, buffer, size, now, ran, touched, made, taken }));
      say(
        `"empty" counts free places and "full" counts items. The mutex lets one thread at a time touch the buffer.`
      );
      for (const me of order) {
        const t = th[me];
        const op = code[me][t.pc];
        const who = cap(NAME[me]);
        const [, kind, name] = op.match(/^(wait|post)\((\w+)\)$/) || [];
        if (t.asleep) continue; // only a post can wake it
        now = me;
        ran = t.pc;
        touched = name || "buffer";
        if (kind === "wait" && sem[name] === 0) {
          t.asleep = name;
          const both = th.P.asleep && th.C.asleep;
          say(
            both
              ? `${who} waits for ${name}, but the ${
                  NAME[me === "P" ? "C" : "P"]
                } fell asleep holding it. Now both sleep forever.`
              : `${name} is 0, so the ${NAME[me]} goes to sleep${
                  name === "full"
                    ? ". There is nothing to take"
                    : name === "empty"
                    ? ". There is no room"
                    : ""
                }.`,
            { stuck: both }
          );
          if (both) break;
          continue;
        }
        const woke = t.woken;
        t.woken = false;
        t.pc = (t.pc + 1) % 5;
        if (kind === "wait") {
          sem[name]--;
          say(
            `${woke ? `The ${NAME[me]} is awake again and takes ${name}` : `${who} takes ${name}`}: ${
              sem[name] + 1
            } becomes ${sem[name]}.`
          );
        } else if (kind === "post") {
          sem[name]++;
          const sleeper = Object.keys(th).find((k) => th[k].asleep === name);
          if (sleeper) Object.assign(th[sleeper], { asleep: null, woken: true });
          say(`${who} adds 1 to ${name}: ${sem[name]}.${sleeper ? ` That wakes the ${NAME[sleeper]}.` : ""}`);
        } else if (me === "P") {
          buffer.push(++made);
          say(`${who} puts item ${made} in the buffer.`);
        } else {
          taken = buffer.shift();
          say(`${who} takes item ${taken}, the oldest one.`);
        }
      }
      // An open run stops here and waits for the next choice.
      if (open && !(th.P.asleep && th.C.asleep)) return steps;
      now = null;
      touched = null;
      const stuck = th.P.asleep && th.C.asleep;
      say(
        stuck
          ? "Deadlock. The consumer waits for an item while holding the lock the producer needs to make one."
          : `Made ${made}, taken ${taken || "none"}. Nobody wasted time checking over and over.`,
        { stuck, end: true }
      );
      return steps;
    },
  };
})());
