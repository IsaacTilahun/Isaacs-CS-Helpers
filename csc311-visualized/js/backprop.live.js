/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Backprop.live = (() => {
  const r = (v) => String(Live.clamp(Math.round(v * 100) / 100, -5, 5));
  return {
    slides: ["x", "w", "b", "v", "t"].map((k) => ({ field: k, label: k, min: -3, max: 4, step: 0.25 })),
    buttons: [
      {
        t: "Take a step downhill",
        then: "end",
        do: (raw, { steps }) => {
          const { after } = steps.at(-1).state;
          return { ...raw, w: r(after.w), b: r(after.b), v: r(after.v) };
        },
      },
    ],
    tip: "Press Take a step downhill several times and watch the loss L fall.",
  };
})();
