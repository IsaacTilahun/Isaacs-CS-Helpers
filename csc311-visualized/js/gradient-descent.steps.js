/* Full-batch gradient descent for a line, with exact contours. No DOM. */
const GradientDescent = (VISUALIZATIONS.GradientDescent = (() => {
  const MAX_ITER = 40;
  const SHOWN = 8; // steps that get a caption of their own
  const SMALL = 0.02;

  const parseInput = (raw) => {
    const parts = String(raw.points ?? "")
      .split(/[\n;]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const points = [];
    for (const p of parts) {
      const m = p.match(/^(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)$/);
      if (!m) return { ok: false, error: `"${p}" should be an x and a y, like: 2 3.5` };
      const [x, y] = [+m[1], +m[2]];
      if (Math.abs(x) > 5 || Math.abs(y) > 10)
        return {
          ok: false,
          error: `(${x}, ${y}) is off the chart. Keep x within 5 and y within 10 of zero.`,
        };
      points.push({ x, y });
    }
    if (points.length < 2) return { ok: false, error: "Use at least 2 points." };
    if (points.length > 200) return { ok: false, error: Parse.over(points.length, 200, "points") };
    if (new Set(points.map((p) => p.x)).size < 2)
      return {
        ok: false,
        error: "All the points have the same x, so many lines fit equally well. Add a different x.",
      };
    const num = (name, lo, hi) => {
      const t = String(raw[name] ?? "").trim();
      return /^-?(\d+\.?\d*|\.\d+)$/.test(t) && +t >= lo && +t <= hi ? +t : null;
    };
    const rate = num("rate", 0.001, 2);
    const w = num("w", -5, 5);
    const b = num("b", -5, 5);
    if (rate === null) return { ok: false, error: "The learning rate must be a number from 0.001 to 2." };
    if (w === null || b === null)
      return { ok: false, error: "The starting w and b must be numbers from -5 to 5." };
    return { ok: true, input: { points, rate, w, b } };
  };

  const loss = (pts, w, b) => pts.reduce((t, p) => t + (w * p.x + b - p.y) ** 2, 0) / (2 * pts.length);
  const gradient = (pts, w, b) => ({
    w: pts.reduce((t, p) => t + (w * p.x + b - p.y) * p.x, 0) / pts.length,
    b: pts.reduce((t, p) => t + (w * p.x + b - p.y), 0) / pts.length,
  });

  /* The loss is a quadratic bowl: its minimum and curvature describe it fully. */
  const bowl = (pts) => {
    const n = pts.length;
    const mean = (f) => pts.reduce((t, p) => t + f(p), 0) / n;
    const xx = mean((p) => p.x * p.x);
    const x = mean((p) => p.x);
    const xy = mean((p) => p.x * p.y);
    const y = mean((p) => p.y);
    const det = xx - x * x;
    const w = (xy - x * y) / det;
    const b = (xx * y - x * xy) / det;
    // Eigenvalues and first eigenvector of the Hessian [[xx, x], [x, 1]].
    const mid = (xx + 1) / 2;
    const r = Math.hypot((xx - 1) / 2, x);
    const angle = Math.atan2(2 * x, xx - 1) / 2;
    return { w, b, high: mid + r, low: mid - r, angle, floor: loss(pts, w, b) };
  };

  const generateSteps = ({ points, rate, w: w0, b: b0 }) => {
    const best = bowl(points);
    const steps = [];
    const path = [{ w: w0, b: b0 }];
    const losses = [loss(points, w0, b0)];
    let w = w0;
    let b = b0;
    let g = gradient(points, w, b);
    const f = (v) => {
      const a = Math.abs(v);
      return (
        a >= 1e5 ? v.toExponential(1) : a >= 100 ? v.toFixed(0) : v.toFixed(a < 0.1 && a > 0 ? 3 : 2)
      ).replace("-", "\u2212");
    };
    const push = (phase, codeLine, caption) =>
      steps.push({
        caption,
        codeLine,
        state: {
          points,
          rate,
          best,
          phase,
          path: path.map((p) => ({ ...p })),
          losses: losses.slice(),
          g: { ...g },
        },
      });

    push(
      "start",
      1,
      `Every spot on the map is one line, with its own w and b. Spots on the same ring have the same loss, and the cross has the least. Start at (${f(
        w
      )}, ${f(b)}).`
    );
    if (Math.hypot(g.w, g.b) >= SMALL)
      push(
        "gradient",
        3,
        `The gradient is (${f(g.w)}, ${f(
          g.b
        )}). It points uphill, so the arrow shows the opposite direction, scaled by the learning rate ${rate}.`
      );

    let result = "limit";
    let crossed = false; // whether the last step went past the lowest point in its direction
    let quietFrom = null; // after a few steps, the rest are told as one
    const catchUp = () => {
      if (!quietFrom) return;
      const last = losses.length - 1;
      push(
        "move",
        4,
        `Steps ${quietFrom} to ${last}: ${
          crossed ? "it keeps jumping across the valley" : "smaller and smaller steps"
        }. The loss drops from ${f(losses[quietFrom - 1])} to ${f(losses[last])}.`
      );
      quietFrom = null;
    };
    for (let i = 1; i <= MAX_ITER; i++) {
      if (Math.hypot(g.w, g.b) < SMALL) {
        result = "converged";
        break;
      }
      const before = { w, b, loss: losses[losses.length - 1] };
      w -= rate * g.w;
      b -= rate * g.b;
      path.push({ w, b });
      losses.push(loss(points, w, b));
      g = gradient(points, w, b);
      const now = losses[losses.length - 1];
      const up = now > before.loss + 1e-12;
      // Uphill again in the direction we came from: the step went past the lowest point.
      crossed = g.w * (w - before.w) + g.b * (b - before.b) > 0;
      if (i > SHOWN && !up) {
        quietFrom ??= i;
        continue;
      }
      catchUp();
      push(
        up ? "up" : "move",
        4,
        `Step ${i}: w goes to ${f(w)} and b to ${f(b)}. The loss ${
          up
            ? `goes up, from ${f(before.loss)} to ${f(now)}. The step was too big`
            : `drops from ${f(before.loss)} to ${f(now)}`
        }${!up && crossed ? ", though the step jumped across the valley" : ""}.`
      );
      if (now > 50 * (losses[0] + 1) || (up && i >= 12)) {
        result = "diverged";
        break;
      }
    }
    catchUp();
    const last = losses[losses.length - 1];
    const took = path.length - 1;
    push(
      result,
      5,
      result === "converged"
        ? `The gradient is almost zero after ${took} step${
            took === 1 ? "" : "s"
          }, so this is the bottom of the valley. The line is y = ${f(w)}x + ${f(b)}.`.replace(
            "+ \u2212",
            "\u2212 "
          )
        : result === "diverged"
        ? `Diverged. The loss is ${f(last)} and climbing. For this data, any rate above ${f(
            2 / best.high
          )} overshoots further on every step.`
        : `Stopped after ${took} steps with loss ${f(last)}. The best possible is ${f(best.floor)}, so ${
            last - best.floor < 0.01
              ? "it is nearly there"
              : crossed
              ? "it keeps jumping across the valley, and a smaller rate would get closer"
              : "a larger learning rate would get closer in the same time"
          }.`
    );
    return steps;
  };

  const base = { points: "-2 -3\n-1 -1\n0 1\n1 2\n2 5\n3 6", rate: "0.2", w: "-1.5", b: "-2" };
  return {
    colours: { active: "Current line and position", done: "Steps so far", error: "The loss went up" },
    pseudocode: [
      "start with some w and b",
      "repeat:",
      "  g = gradient of the loss at (w, b)",
      "  (w, b) = (w, b) - rate \u00d7 g",
      "until g is almost zero",
    ],
    fields: [
      { name: "rate", label: "Learning rate", type: "text", numeric: true, hint: "0.001 to 2" },
      { name: "w", label: "Starting w (slope)", type: "text" },
      { name: "b", label: "Starting b (intercept)", type: "text" },
      { name: "points", label: "Data points", type: "lines", rows: 6, hint: "One x y pair per line." },
    ],
    presets: [
      { label: "A good rate", raw: base },
      { label: "Too small", raw: { ...base, rate: "0.02" } },
      { label: "Zigzag", raw: { ...base, rate: "0.57" } },
      { label: "Diverges", raw: { ...base, rate: "0.68" } },
    ],
    parseInput,
    generateSteps,
    loss,
    gradient,
    bowl,
  };
})());
