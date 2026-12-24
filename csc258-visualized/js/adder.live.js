/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Adder.live = {
  picks: ["mode"],
  slides: [
    { field: "x", label: "X", min: 0, max: 15 },
    { field: "y", label: "Y", min: 0, max: 15 },
  ],
  hits: [
    {
      on: /^in(a|b|cin)$/,
      says: "Flip this input",
      then: "end",
      do: (raw, { m }) => ({ ...raw, [m[1]]: raw[m[1]] === "1" ? "0" : "1" }),
    },
    {
      on: /^([xy])([0-3])$/,
      says: "Flip this bit",
      then: "end",
      do: (raw, { m }) => ({ ...raw, [m[1]]: String(raw[m[1]] ^ (1 << m[2])) }),
    },
  ],
  tip: "Click an input to flip it.",
};
