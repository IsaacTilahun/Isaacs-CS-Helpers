/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
GradientDescent.live = (() => {
  const P = 34;
  const BOX = 298;
  const r = (v) => String(Math.round(v * 100) / 100); // the scales in gradient-descent.view.js
  return {
    slides: [{ field: "rate", label: "Learning rate", min: 0.01, max: 0.8, step: 0.01 }],
    buttons: [{ t: "Walk down", then: "start", do: (raw) => ({ ...raw }) }],
    area: {
      panel: '[data-k="panel-loss"] svg',
      do: (raw, { at: [x, y], s }) => {
        const reach = Math.max(2, Math.abs(s.path[0].w - s.best.w), Math.abs(s.path[0].b - s.best.b)) * 1.25;
        return {
          ...raw,
          w: r(s.best.w - reach + Live.clamp((x - P) / BOX, 0, 1) * 2 * reach),
          b: r(s.best.b + reach - Live.clamp((y - 8) / BOX, 0, 1) * 2 * reach),
        };
      },
      then: "start",
    },
    drags: [
      {
        on: /^p(\d+)$/,
        says: "Move this point",
        then: "end",
        do: (raw, { m, at: [, y], s }) => {
          const ys = s.points.map((p) => p.y);
          const lo = Math.min(...ys, 0) - 2;
          const hi = Math.max(...ys, 0) + 2;
          const to = Live.clamp(Math.round((hi - ((y - 8) / BOX) * (hi - lo)) * 2) / 2, -9, 9);
          return { ...raw, points: s.points.map((p, i) => `${p.x} ${i === +m[1] ? to : p.y}`).join("\n") };
        },
      },
    ],
    tip: "Click the left plot to start somewhere else. Drag a point on the right up or down.",
  };
})();
