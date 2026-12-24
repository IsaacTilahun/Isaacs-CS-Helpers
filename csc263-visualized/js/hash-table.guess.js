/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
HashTable.guess = (s, n, { next }) => {
  const isNew = n.key !== null && / mod /.test(next.caption);
  if (isNew) {
    const slot = n.key % n.size;
    const near = [slot + 1, slot + n.size - 1, Math.floor(n.key / n.size)].map((i) => i % n.size);
    const options = Live.choices(slot, near);
    return {
      ask: `The table has ${n.size} slots. Which slot does ${n.key} belong to?`,
      options,
      right: slot,
      why: `${n.key} divided by ${n.size} leaves ${slot}.`,
      parts: Object.fromEntries(options.map((i) => [i, `s${i}`])),
    };
  }
  if (n.method === "probe" && n.op === "insert" && n.at !== s.at && n.key === s.key && s.key !== null)
    return {
      ask: `Slot ${s.at} is taken. Where does ${n.key} look next?`,
      options: Live.choices(n.at, [(s.at + n.size - 1) % n.size, (s.at + 2) % n.size], 3),
      right: n.at,
    };
  return null;
};
HashTable.random = () => {
  const keys = Live.distinct(4, 1, 40);
  return { ops: keys.join(" "), size: "7", method: Live.one(["chain", "probe"]) };
};
