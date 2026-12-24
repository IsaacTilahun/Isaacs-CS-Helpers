/* A subject, its list of observers, and the calls between them. No DOM. */
const Observer = (VISUALIZATIONS.Observer = (() => {
  const MAX_OPS = 200;
  const MAX_OBSERVERS = 20;

  const parseInput = (raw) => {
    const lines = String(raw.ops ?? "")
      .split(/[\n;]+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one line, like: subscribe Ana" };
    if (lines.length > MAX_OPS)
      return { ok: false, error: `That is ${lines.length} lines. The limit is ${MAX_OPS}.` };
    const ops = [];
    const names = new Set();
    for (const l of lines) {
      const m = l.match(/^(subscribe|unsubscribe)\s+([a-z][a-z0-9]{0,9})$/i);
      const b = l.match(/^bid\s+(\d{1,6})$/i);
      if (b) {
        if (+b[1] === 0) return { ok: false, error: "A bid must be at least 1." };
        ops.push({ op: "bid", amount: +b[1] });
      } else if (m) {
        const name = m[2][0].toUpperCase() + m[2].slice(1);
        names.add(name);
        ops.push({ op: m[1].toLowerCase(), name });
      } else
        return {
          ok: false,
          error: `"${l.slice(
            0,
            30
          )}" is not understood. Use subscribe Name, unsubscribe Name or bid 40. Names have up to 10 letters.`,
        };
    }
    if (names.size > MAX_OBSERVERS)
      return { ok: false, error: `That names ${names.size} observers. The limit is ${MAX_OBSERVERS}.` };
    return { ok: true, input: { ops } };
  };

  const generateSteps = ({ ops }) => {
    const steps = [];
    const names = [...new Set(ops.filter((o) => o.name).map((o) => o.name))];
    const list = [];
    const seen = Object.fromEntries(names.map((n) => [n, null]));
    let bid = 0;
    const push = (codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: { names, list: list.slice(), seen: { ...seen }, bid, message: null, told: [], ...more },
      });
    const and = (xs) =>
      xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

    push(1, "The auction starts with no bids and an empty list of observers.");
    for (const o of ops) {
      if (o.op === "subscribe") {
        const dup = list.includes(o.name);
        push(3, `${o.name} calls subscribe on the auction and passes itself in.`, {
          message: { from: o.name, text: "subscribe(this)" },
        });
        if (!dup) list.push(o.name);
        push(
          3,
          dup
            ? `${o.name} is already in the list, so nothing changes. Adding it twice would notify it twice.`
            : `The auction adds ${o.name} to its list. ${
                bid
                  ? `${o.name} has not been told the current bid of ${bid}, and will only hear about the next one.`
                  : "It now has someone to tell."
              }`,
          { hot: dup ? null : o.name }
        );
      } else if (o.op === "unsubscribe") {
        const there = list.includes(o.name);
        push(4, `${o.name} calls unsubscribe on the auction.`, {
          message: { from: o.name, text: "unsubscribe(this)" },
        });
        if (there) list.splice(list.indexOf(o.name), 1);
        push(
          4,
          there
            ? `The auction removes ${o.name} from its list. ${
                seen[o.name] === null
                  ? ""
                  : `${o.name} still remembers ${seen[o.name]}, and will not hear about later bids.`
              }`.trim()
            : `${o.name} was not in the list, so nothing changes.`
        );
      } else {
        if (o.amount <= bid) {
          push(
            7,
            `A bid of ${o.amount} arrives, but it does not beat ${bid}. It is rejected and nobody is notified.`,
            { rejected: o.amount }
          );
          continue;
        }
        bid = o.amount;
        push(
          8,
          `A bid of ${bid} arrives and becomes the highest. ${
            list.length
              ? "The auction has changed, but no observer knows yet."
              : "The list is empty, so there is nobody to tell."
          }`,
          { changed: true }
        );
        const told = [];
        for (const name of list) {
          push(
            10,
            `The auction calls update(${bid}) on the ${
              told.length ? "next" : "first"
            } observer in its list, which is ${name}.`,
            { message: { to: name, text: `update(${bid})` }, told: told.slice() }
          );
          seen[name] = bid;
          told.push(name);
        }
        if (told.length) {
          const stale = names.filter((n) => !list.includes(n) && seen[n] !== null && seen[n] !== bid);
          push(
            9,
            `Everyone in the list now has ${bid}.${
              stale.length
                ? ` ${stale.length > 3 ? `${stale.length} observers` : and(stale)} left earlier and still ${
                    stale.length > 1 ? "show old values" : `shows ${seen[stale[0]]}`
                  }.`
                : ""
            }`,
            { told, stale }
          );
        }
      }
    }
    return steps;
  };

  return {
    colours: {
      active: "Being called, or just changed",
      done: "Notified of this bid",
      error: "Out of date, or rejected",
    },
    codeTitle: "Auction.java",
    pseudocode: [
      "class Auction {",
      "  List<Observer> observers; int highest;",
      "  void subscribe(o)   { observers.add(o); }",
      "  void unsubscribe(o) { observers.remove(o); }",
      "",
      "  void bid(int amount) {",
      "    if (amount <= highest) return;",
      "    highest = amount;",
      "    for (Observer o : observers)",
      "      o.update(highest);",
      "  }",
      "}",
    ],
    fields: [
      {
        name: "ops",
        label: "Events, in order",
        type: "lines",
        rows: 7,
        hint: "subscribe Name, unsubscribe Name, or bid 40. One per line.",
      },
    ],
    presets: [
      { label: "Two observers", raw: { ops: "subscribe Ana\nsubscribe Display\nbid 20\nbid 35" } },
      {
        label: "Leaving early",
        raw: { ops: "subscribe Ana\nsubscribe Ben\nsubscribe Display\nbid 20\nunsubscribe Ben\nbid 45" },
      },
      { label: "Joining late", raw: { ops: "subscribe Ana\nbid 30\nsubscribe Logger\nbid 25\nbid 50" } },
      { label: "Nobody listening", raw: { ops: "bid 10\nsubscribe Ana\nunsubscribe Ana\nbid 20" } },
    ],
    parseInput,
    generateSteps,
  };
})());
