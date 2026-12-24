/* Chaining and linear probing, including why deleted slots need a mark. */
const HashTable = (VISUALIZATIONS.HashTable = (() => {
  const GONE = "gone";
  return {
    colours: { active: "The slot being looked at", done: "Already looked at", error: "Not found" },
    GONE,
    fields: [
      {
        name: "ops",
        label: "Operations",
        type: "text",
        hint: "A number inserts it, -5 deletes 5, and ?5 looks for 5.",
      },
      { name: "size", label: "Table size", type: "text", numeric: true, hint: "3 to 50." },
      {
        name: "method",
        label: "When two keys collide",
        type: "select",
        options: [
          ["chain", "Chaining: keep a list"],
          ["probe", "Probing: try the next slot"],
          ["unsafe", "Probing, but deletes just empty the slot"],
        ],
      },
    ],
    presets: [
      { label: "Chaining", raw: { ops: "10 17 5 3 24 ?24 -17", size: "7", method: "chain" } },
      { label: "Probing", raw: { ops: "10 17 5 3 24 ?24", size: "7", method: "probe" } },
      { label: "Deleting with a mark", raw: { ops: "10 17 24 -17 ?24", size: "7", method: "probe" } },
      { label: "Deleting without one", raw: { ops: "10 17 24 -17 ?24", size: "7", method: "unsafe" } },
    ],
    parseInput(raw) {
      const size = Parse.whole(raw.size, { name: "The size", lo: 3, hi: 50 });
      if (size.error) return { ok: false, error: size.error };
      const parts = String(raw.ops ?? "")
        .replace(/\u2212/g, "-")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean);
      const odd = parts.find((p) => !/^[-?]?\d{1,3}$/.test(p));
      if (odd)
        return { ok: false, error: `Cannot read "${odd.slice(0, 10)}". Use 12, -12 or ?12, up to 999.` };
      if (!parts.length) return { ok: false, error: "Enter at least one operation, such as 12." };
      if (parts.length > 200) return { ok: false, error: Parse.over(parts.length, 200, "operations") };
      return {
        ok: true,
        input: {
          size: size.value,
          method: raw.method,
          ops: parts.map((p) => ({
            op: p[0] === "-" ? "delete" : p[0] === "?" ? "find" : "insert",
            key: +p.replace(/\D/g, ""),
          })),
        },
      };
    },
    generateSteps({ ops, size, method }) {
      const chain = method === "chain";
      const slots = Array.from({ length: size }, () => (chain ? [] : null));
      let at = null;
      let key = null;
      let op = null;
      let tried = [];
      let outcome = null;
      let looks = 0;
      const { steps, say } = Track(() => ({ slots, size, method, at, key, op, tried, outcome, looks }));
      say(
        chain
          ? `There are ${size} slots, and each one holds a list. The key decides the slot: key mod ${size}.`
          : `There are ${size} slots, and each one holds one key. Start at key mod ${size}, and if it is taken try the next.`
      );
      for (const o of ops) {
        ({ op, key } = o);
        const h = key % size;
        const verb = { insert: "Insert", find: "Look for", delete: "Delete" }[op];
        at = h;
        tried = [];
        outcome = null;
        if (chain) {
          const L = slots[h];
          const i = L.indexOf(key);
          if (op === "insert" && !L.length) {
            L.push(key);
            looks = 0;
            outcome = "ok";
            say(`Insert ${key}. ${key} mod ${size} is ${h}. That list is empty, so put ${key} in it.`);
            continue;
          }
          say(
            `${verb} ${key}. ${key} mod ${size} is ${h}. That list has ${L.length} key${
              L.length === 1 ? "" : "s"
            } in it.`
          );
          looks = i < 0 ? L.length : i + 1;
          if (op === "insert") {
            if (i < 0) L.push(key);
            outcome = "ok";
            say(
              i < 0
                ? `A collision, but that is fine. Add ${key} to the end of the list.`
                : `${key} is already there, so nothing changes.`
            );
          } else if (op === "find") {
            outcome = i < 0 ? "missing" : "ok";
            say(
              i < 0
                ? `${key} is not in the list for slot ${h}, so it is not in the table.`
                : `Found ${key} after looking at ${looks} key${
                    looks > 1 ? "s" : ""
                  }. No other slot was checked.`
            );
          } else {
            if (i >= 0) L.splice(i, 1);
            outcome = i < 0 ? "missing" : "ok";
            say(
              i < 0
                ? `${key} is not there, so there is nothing to delete.`
                : `Take ${key} out of the list. The rest is not affected.`
            );
          }
          continue;
        }
        let free = null;
        let found = null;
        let stop = null;
        for (let j = 0; j < size; j++) {
          const p = (h + j) % size;
          const v = slots[p];
          at = p;
          tried.push(p);
          const lead = j ? "" : `${verb} ${key}. ${key} mod ${size} is ${h}. `;
          if (v === null) {
            stop = p;
            if (op === "insert" && free === null) {
              slots[p] = key;
              outcome = "ok";
              say(`${lead}Slot ${p} is empty, so put ${key} there.`);
              break;
            }
            say(`${lead}Slot ${p} is empty${op === "insert" ? "." : ", so the search stops."}`);
            break;
          }
          if (v === key) {
            found = p;
            say(`${lead}Slot ${p} has ${key}.`);
            break;
          }
          if (v === GONE) {
            free ??= p;
            say(`${lead}Slot ${p} is marked as deleted. Keep going, since ${key} could be further on.`);
          } else say(`${lead}Slot ${p} is taken by ${v}. Try the next one.`);
        }
        looks = tried.length;
        if (outcome === "ok") continue; // already in its slot
        if (op === "insert") {
          const put = free;
          if (found !== null) {
            outcome = "ok";
            say(`${key} is already in the table, so nothing changes.`);
          } else if (put === null) {
            outcome = "missing";
            say(`Every slot is taken. ${key} does not fit, and a real table would have grown by now.`);
          } else {
            slots[put] = key;
            at = put;
            outcome = "ok";
            say(`${key} is not in the table. Put it in slot ${put}, the first marked slot we passed.`);
          }
        } else if (op === "find") {
          const lost = found === null && slots.includes(key);
          outcome = found === null ? "missing" : "ok";
          say(
            found !== null
              ? `Found it after looking at ${looks} slot${looks > 1 ? "s" : ""}.`
              : lost
              ? `The search says ${key} is missing, but it is right there in slot ${slots.indexOf(
                  key
                )}. The emptied slot cut it off.`
              : `${key} is not in the table.`,
            { lost }
          );
        } else if (found === null) {
          outcome = "missing";
          say(`${key} is not in the table, so there is nothing to delete.`);
        } else {
          slots[found] = method === "unsafe" ? null : GONE;
          outcome = "ok";
          say(
            method === "unsafe"
              ? `Empty slot ${found}. This looks harmless, but watch the next search.`
              : `Mark slot ${found} as deleted, so that searches know to carry on past it.`
          );
        }
      }
      at = key = op = null;
      tried = [];
      const n = chain ? slots.flat().length : slots.filter((v) => v !== null && v !== GONE).length;
      say(
        `Done. ${n} key${n === 1 ? "" : "s"} in ${size} slots. ${
          chain
            ? `The longest list has ${Math.max(
                ...slots.map((list) => list.length)
              )}. Lists stay short when the keys spread out evenly.`
            : "The fuller the table, the longer the walks."
        }`
      );
      return steps;
    },
  };
})());
