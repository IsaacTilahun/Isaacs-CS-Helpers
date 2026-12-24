/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Journaling.live = {
  // Without a journal there are only three writes, so make sure the crash still happens.
  picks: [
    { field: "mode", fix: (raw) => (raw.mode === "plain" && +raw.crash > 2 ? { ...raw, crash: "1" } : raw) },
  ],
  slides: [
    {
      field: "crash",
      label: "Writes before the crash",
      min: 0,
      max: (raw) => (raw.mode === "plain" ? 3 : 8),
      show: (v, raw) => (v >= (raw.mode === "plain" ? 3 : 8) ? "none" : String(v)),
    },
  ],
  buttons: [
    {
      t: "Cut the power now",
      then: "on",
      do: (raw, { i, s }) => {
        if (s.crashed || s.end) return "It is already over. Go back a few steps, then cut the power.";
        return { ...raw, crash: String(Math.min(i, 8)) }; // every step after the first is one write
      },
    },
  ],
  tip: "Press Play, then cut the power at the worst moment you can find.",
};
