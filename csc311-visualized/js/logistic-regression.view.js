/* Students on two lines, passed on top and failed underneath, with the curve in between. */
LogisticRegression.view = (s) => {
  const { X, Y, W, H } = LogisticRegression.scale;
  const { squash } = LogisticRegression;
  const n = (v) => Math.round(v * 10) / 10;
  const chance = (x) => squash(s.w * x + s.b);
  const line = (x1, y1, x2, y2, look) => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" ${look}/>`;

  let g = [0, 0.5, 1]
    .map(
      (p) =>
        line(X(0), Y(p), X(10), Y(p), 'stroke="var(--line)"') +
        Draw.text({ x: X(0) - 12, y: Y(p), t: `${100 * p}%`, anchor: "end", cls: "small dim" })
    )
    .join("");
  for (let hours = 0; hours <= 10; hours += 2)
    g += Draw.text({ x: X(hours), y: Y(0) + 26, t: hours, anchor: "middle", cls: "small dim" });
  g += Draw.text({ x: X(5), y: Y(0) + 44, t: "hours studied", anchor: "middle", cls: "dim" });

  if (s.border !== null)
    g +=
      line(
        X(s.border),
        Y(0),
        X(s.border),
        Y(1),
        'stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"'
      ) + Draw.text({ x: X(s.border), y: Y(1) - 20, t: "border", anchor: "middle", cls: "small" });
  if (s.gaps)
    s.points.forEach(([x, y], i) => {
      g += Draw.edge({
        k: "gap" + i,
        x1: X(x),
        y1: Y(y),
        x2: X(x),
        y2: Y(chance(x)),
        r1: 6,
        tone: "error",
        cls: "thick",
      });
    });
  if (s.curve) {
    const path = Array.from({ length: 101 }, (_, i) => `${n(X(i / 10))} ${n(Y(chance(i / 10)))}`).join("L");
    g += `<path data-k="curve" d="M${path}" fill="none" stroke="var(--strong)" stroke-width="3.5"/>`;
  }
  if (s.asked !== null)
    g +=
      Draw.edge({
        k: "ask",
        x1: X(s.asked),
        y1: Y(0),
        x2: X(s.asked),
        y2: Y(chance(s.asked)),
        tone: "done",
        cls: "thick",
      }) + Draw.node({ k: "answer", x: X(s.asked), y: Y(chance(s.asked)), r: 9, tone: "done" });
  s.points.forEach(([x, y], i) => {
    g += `<circle data-k="p${i}" cx="${n(X(x))}" cy="${n(Y(y))}" r="7" fill="${
      y ? "var(--ink)" : "var(--page)"
    }" stroke="var(--ink)" stroke-width="2"/>`;
  });

  const f = (v) => v.toFixed(2).replace("-", "\u2212");
  return (
    Draw.pic(W, H, g, "Chance of passing by hours studied", 0.78) +
    (s.curve
      ? Draw.panel(
          "",
          Draw.facts([
            ["w", f(s.w)],
            ["b", f(s.b)],
            ["loss", f(s.loss)],
            ["steps taken", s.taken],
          ]),
          {
            k: "numbers",
          }
        )
      : "")
  );
};
/** Where hours and chances are in the drawing. The live controls use it to read a click. */
LogisticRegression.scale = {
  W: 424,
  H: 296,
  X: (hours) => 50 + hours * 36,
  Y: (chance) => 236 - chance * 196,
};
