/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Overfitting.live = {
  slides: [{ field: "n", label: "Training points", min: 10, max: 40 }],
  buttons: [
    { t: "New random points", then: "end", do: (raw) => ({ ...raw, seed: String(Live.int(1, 99)) }) },
  ],
  tip: "Go back through the steps to see the curve at each degree.",
};
