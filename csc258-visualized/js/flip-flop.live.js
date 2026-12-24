/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
FlipFlop.live = {
  buttons: [
    {
      t: "Random input",
      then: "end",
      do: (raw) => ({ ...raw, d: Array.from({ length: raw.d.length }, () => Live.int(0, 1)).join("") }),
    },
  ],
  area: {
    do: (raw, { at: [x, y] }) => {
      const { X, U } = FlipFlop.scale(raw.d.length);
      const t = Math.floor((x - X) / U);
      if (t < 0 || t >= raw.d.length || y < 72 || y > 144) return "Click on the line for input D.";
      return { ...raw, d: [...raw.d].map((c, i) => (i === t ? (c === "1" ? "0" : "1") : c)).join("") };
    },
  },
  tip: "Click the D line to flip D at that moment.",
};
