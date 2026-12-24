/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Knn.live = (() => {
  const r = (v) => String(Live.clamp(Math.round(v * 10) / 10, 0, 10));
  const move = (raw, { at: [x, y] }) => ({ ...raw, x: r((x - 8) / 40.4), y: r((412 - y) / 40.4) }); // the scale in knn.view.js
  return {
    slides: [{ field: "k", label: "k", min: 1, max: 20 }],
    drags: [{ on: /^new$/, says: "Move the new point", then: "end", do: move }],
    area: { do: move },
    tip: "Drag the \u2715, or click anywhere to move it there.",
  };
})();
