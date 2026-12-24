/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
FlipFlop.live = {
  buttons: [
    {
      t: "Random input",
      then: "end",
      do: (raw) => ({ ...raw, d: Array.from({ length: raw.d.length }, () => Live.int(0, 1)).join("") }),
    },
    { t: "Play it", then: "start", do: (raw) => ({ ...raw }) },
  ],
  area: {
    do: (raw, { at: [x, y] }) => {
      const t = Math.floor((x - 112) / 50); // the grid in flip-flop.view.js
      if (t < 0 || t >= raw.d.length || y < 72 || y > 144) return "Click on the line for input D.";
      return { ...raw, d: [...raw.d].map((c, i) => (i === t ? (c === "1" ? "0" : "1") : c)).join("") };
    },
  },
  tip: "Click the D line to flip D at that moment.",
};
