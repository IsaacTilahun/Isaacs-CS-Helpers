/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
TwosComplement.live = {
  types: [{ field: "problem", size: 8, then: "start" }],
  picks: ["bits"],
  buttons: [
    {
      t: "Random problem",
      then: "start",
      do: (raw) => {
        const high = 2 ** (raw.bits - 1) - 1;
        const [a, b] = [Live.int(-high, high), Live.int(-high, high)];
        return {
          ...raw,
          problem: TwosComplement.write({ op: Live.one(["add", "subtract", "write"]), a, b }),
        };
      },
    },
  ],
  hits: [
    {
      on: /^b(\d)-(\d)$/,
      says: "Flip this bit",
      then: "end",
      when: (raw, m, s) => !!s.rows[m[1]]?.from,
      do: (raw, { m, s }) => {
        const row = s.rows[m[1]];
        if (!row?.from || row.bits.includes(null)) return null;
        const bits = row.bits.map((bit, i) => (i === +m[2] ? 1 - bit : bit));
        const problem = TwosComplement.read(raw.problem);
        return {
          ...raw,
          problem: TwosComplement.write({ ...problem, [row.from]: TwosComplement.valueOf(bits) }),
        };
      },
    },
  ],
  tip: "Type your own problem, like 5 - 3 or -6. The steps show how to do it by hand.",
};
