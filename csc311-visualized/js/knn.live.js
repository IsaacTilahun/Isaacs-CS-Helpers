/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Knn.live = (() => {
  const round = (v) => String(Live.clamp(Math.round(v * 10) / 10, 0, 10));
  const spot = ([x, y]) => [round((x - 8) / 40.4), round((412 - y) / 40.4)]; // the scale in knn.view.js
  const moveNew = (raw, { at }) => {
    const [x, y] = spot(at);
    return { ...raw, x, y };
  };
  const addHere = (shape) => ({
    t: `Add a ${shape} at the \u2715`,
    then: "end",
    do: (raw) => ({ ...raw, points: `${raw.points}\n${raw.x} ${raw.y} ${shape}` }),
  });
  return {
    slides: [{ field: "k", label: "k", min: 1, max: 20 }],
    buttons: [addHere("circle"), addHere("square")],
    drags: [
      { on: /^new$/, says: "Move the new point", then: "end", do: moveNew },
      {
        on: /^p(\d+)$/,
        says: "Move this point",
        then: "end",
        do: (raw, { m, at }) => {
          const points = Live.rows(raw.points);
          if (!points[m[1]]) return null;
          points[m[1]] = [...spot(at), points[m[1]].split(/\s+/).at(-1)].join(" ");
          return { ...raw, points: points.join("\n") };
        },
      },
    ],
    hits: [
      {
        on: /^p(\d+)$/,
        says: "Remove this point",
        then: "end",
        do: (raw, { m }) => {
          const left = Live.without(Live.rows(raw.points), m[1]);
          return left.length ? { ...raw, points: left.join("\n") } : "Keep at least one point.";
        },
      },
    ],
    area: { do: moveNew },
    tip: "Drag the \u2715, or click an empty place to move it there. Drag any other point to move it, or click it to remove it.",
  };
})();
