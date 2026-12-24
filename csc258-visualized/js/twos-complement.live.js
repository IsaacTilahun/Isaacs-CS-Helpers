/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
TwosComplement.live = {
  picks: ["op"],
  slides: [
    { field: "a", label: "First", min: -8, max: 7 },
    { field: "b", label: "Second", min: -8, max: 7 },
  ],
  hits: [
    {
      on: /^b([01])-([0-3])$/,
      says: "Flip this bit",
      then: "end",
      when: (raw, m) => m[1] === "0" || raw.op === "add",
      do: (raw, { m, s }) => {
        const bits = s.rows[m[1]]?.bits.slice();
        if (!bits) return null;
        bits[m[2]] ^= 1;
        return {
          ...raw,
          [m[1] === "0" ? "a" : "b"]: String(-8 * bits[0] + 4 * bits[1] + 2 * bits[2] + bits[3]),
        };
      },
    },
  ],
  tip: "Click a bit to flip it.",
};
