/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Journaling.live = {
  picks: ["mode"],
  slides: [
    {
      field: "crash",
      label: "Writes before the crash",
      min: 0,
      max: 8,
      show: (v) => (v > 7 ? "none" : String(v)),
    },
  ],
  buttons: [
    {
      t: "Cut the power now",
      then: "on",
      do: (raw, { i, s }) => {
        if (s.down || s.end) return "It is already over. Go back a few steps, then cut the power.";
        return { ...raw, crash: String(Math.min(i, 8)) }; // every step after the first is one write
      },
    },
  ],
  tip: "Press Play, then cut the power at the worst moment you can find.",
};
