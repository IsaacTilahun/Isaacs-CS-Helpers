/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
LogisticRegression.live = {
  slides: [{ field: "ask", label: "Hours to ask about", min: 0, max: 10, step: 0.5 }],
  buttons: [
    {
      t: "Flip a random student",
      then: "end",
      do: (raw) => {
        const rows = Live.rows(raw.points);
        const i = Live.int(0, rows.length - 1);
        rows[i] = rows[i].match(/yes$/i) ? rows[i].replace(/yes$/i, "no") : rows[i].replace(/no$/i, "yes");
        return { ...raw, points: rows.join("\n") };
      },
    },
  ],
  hits: [
    {
      on: /^p(\d+)$/,
      says: "Remove this student",
      then: "end",
      do: (raw, { m }) => {
        const left = Live.without(Live.rows(raw.points), m[1]);
        return left.length > 1 ? { ...raw, points: left.join("\n") } : "Keep at least two students.";
      },
    },
  ],
  area: {
    then: "end",
    do: (raw, { at: [x, y] }) => {
      const { X, Y } = LogisticRegression.scale;
      const hours = Live.clamp(Math.round((x - X(0)) / (X(1) - X(0))), 0, 10);
      return { ...raw, points: `${raw.points}\n${hours} ${y < Y(0.5) ? "yes" : "no"}` };
    },
  },
  tip: "Click the top half to add a student who passed, or the bottom half for one who failed. Click a dot to remove it.",
};
