/* One forward and one backward pass through x -> z -> h -> y -> loss. */
const Backprop = (VISUALIZATIONS.Backprop = (() => {
  const loss = ({ x, w, b, v, t }) => 0.5 * (v * Math.max(0, w * x + b) - t) ** 2;
  const f = (q) => String(Math.round(q * 1000) / 1000 || 0).replace("-", "\u2212");
  const RATE = 0.05;
  return {
    colours: {
      active: "Being computed",
      done: "Adjustable, or finished",
      error: "Gradient (grad) is 0, so nothing flows back",
    },
    loss,
    f,
    RATE,
    fields: [
      ["x", "Input x"],
      ["w", "Weight w"],
      ["b", "Bias b"],
      ["v", "Weight v"],
      ["t", "Target t"],
    ].map(([name, label]) => ({
      name,
      label,
      type: "text",
      hint: name === "x" ? "-5 to 5, up to 2 decimals." : "",
    })),
    presets: [
      { label: "One pass", raw: { x: "2", w: "1", b: "0.5", v: "2", t: "3" } },
      { label: "Too low", raw: { x: "2", w: "0.5", b: "0.5", v: "1", t: "4" } },
      { label: "ReLU switched off", raw: { x: "2", w: "-1", b: "0.5", v: "2", t: "3" } },
    ],
    parseInput(raw) {
      const input = {};
      for (const k of ["x", "w", "b", "v", "t"]) {
        const s = String(raw[k] ?? "")
          .trim()
          .replace("\u2212", "-");
        if (!/^-?\d*\.?\d{1,2}$/.test(s) || Math.abs(+s) > 5)
          return { ok: false, error: `${k} should be a number from -5 to 5 with at most 2 decimals.` };
        input[k] = +s;
      }
      return { ok: true, input };
    },
    generateSteps(input) {
      const { x, w, b, v, t } = input;
      const val = { x, w, b, v, t };
      const grad = {};
      let now = null;
      let back = false;
      let after = null;
      let sum = "";
      const { steps, say } = Track(() => ({ val, grad, now, back, after, sum }));
      say(
        "A tiny network with one hidden unit. w, b and v can be changed. First go forward, to see how wrong it is."
      );
      const go = (k, value, s, text) => {
        val[k] = value;
        now = k;
        sum = s;
        say(text);
      };
      const z = w * x + b;
      const h = Math.max(0, z);
      const y = v * h;
      const L = 0.5 * (y - t) ** 2;
      go(
        "z",
        z,
        `z = w \u00b7 x + b = ${f(w)} \u00b7 ${f(x)} + ${f(b)} = ${f(z)}`,
        "Multiply the input by w, and add b."
      );
      go(
        "h",
        h,
        `h = max(0, z) = ${f(h)}`,
        z > 0
          ? "ReLU lets positive numbers through unchanged."
          : "ReLU turns anything that is not positive into 0."
      );
      go(
        "y",
        y,
        `y = v \u00b7 h = ${f(v)} \u00b7 ${f(h)} = ${f(y)}`,
        `Multiply by v. The network says ${f(y)}, but the target is ${f(t)}.`
      );
      go(
        "L",
        L,
        `L = \u00bd(y \u2212 t)\u00b2 = \u00bd(${f(y - t)})\u00b2 = ${f(L)}`,
        "The loss measures how wrong that is. Now go backward, to see who is to blame."
      );
      back = true;
      const slope = (k, value, s, text) => {
        grad[k] = value + 0;
        now = k;
        sum = s;
        say(text);
      };
      const gy = y - t;
      const gh = gy * v;
      const gz = z > 0 ? gh : 0;
      slope(
        "y",
        gy,
        `dL/dy = y \u2212 t = ${f(gy)}`,
        gy
          ? `If y goes up a little, the loss goes ${gy > 0 ? "up" : "down"} ${f(Math.abs(gy))} times as much.`
          : "The answer is exactly right, so there is nothing to fix."
      );
      slope(
        "v",
        gy * h,
        `dL/dv = dL/dy \u00b7 h = ${f(gy)} \u00b7 ${f(h)} = ${f(gy * h)}`,
        "v is multiplied by h, so its share is the gradient after it times h."
      );
      slope(
        "h",
        gh,
        `dL/dh = dL/dy \u00b7 v = ${f(gy)} \u00b7 ${f(v)} = ${f(gh)}`,
        "And h is multiplied by v, so it gets the gradient times v."
      );
      slope(
        "z",
        gz,
        `dL/dz = dL/dh \u00b7 ${z > 0 ? 1 : 0} = ${f(gz)}`,
        z > 0
          ? "ReLU let z through unchanged, so the gradient passes unchanged too."
          : "ReLU was off. Its slope is 0, so the gradient stops here."
      );
      slope(
        "w",
        gz * x,
        `dL/dw = dL/dz \u00b7 x = ${f(gz)} \u00b7 ${f(x)} = ${f(gz * x)}`,
        "w is multiplied by x, so it gets the gradient times x."
      );
      slope(
        "b",
        gz,
        `dL/db = dL/dz \u00b7 1 = ${f(gz)}`,
        "b is only added, so it gets the gradient as it is."
      );
      now = null;
      const next = { x, t, w: w - RATE * grad.w, b: b - RATE * grad.b, v: v - RATE * grad.v };
      after = { ...next, L: loss(next) };
      sum = "";
      const dead = !grad.w && !grad.b && !grad.v;
      say(
        dead
          ? L
            ? "Every gradient is 0 for this input, so nothing changes. If that happens for every input, it is called a dead ReLU."
            : "Every gradient is 0, and the loss is 0 as well. Training is finished for this example."
          : `Subtract ${RATE} \u00d7 gradient from each: w = ${f(w)} \u2212 ${RATE} \u00b7 ${f(grad.w)} = ${f(
              next.w
            )}. ${
              f(L) === f(after.L)
                ? `The loss is already almost ${f(L)}.`
                : `The loss ${after.L < L ? "falls" : "goes"} from ${f(L)} to ${f(after.L)}.`
            }`
      );
      return steps;
    },
  };
})());
