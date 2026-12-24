/* What you can press, click and drag in this topic. Options: kit/player.js. */
Backprop.live = (() => {
  const r = (v) => String(Live.clamp(Math.round(v * 100) / 100, -5, 5));
  return {
    slides: ["x", "w", "b", "v", "t"].map((k) => ({ field: k, label: k, min: -3, max: 4, step: 0.25 })),
    buttons: [{ t: "Take a step downhill", then: "end", do: (raw, { end }) => ({ ...raw, w: r(end.after.w), b: r(end.after.b), v: r(end.after.v) }) }],
    tip: "Press it again and again and watch the loss L fall.",
  };
})();
