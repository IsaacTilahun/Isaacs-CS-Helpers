/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Backprop.guess = (s, n) => {
  if (!n.now || (n.now === s.now && n.back === s.back)) return null;
  const { val, grad } = s;
  const show = (number) => String(+number.toFixed(2));
  const right = n.back ? n.grad[n.now] : n.val[n.now];
  const ask = {
    z: `z = w · x + b, with w = ${val.w}, x = ${val.x} and b = ${val.b}. What is z?`,
    h: `h is z if z is positive, and 0 if not. z is ${show(val.z ?? 0)}. What is h?`,
    y: `y = v · h, with v = ${val.v} and h = ${show(val.h ?? 0)}. What is y?`,
  };
  const asks = {
    y: `y is ${show(val.y ?? 0)} and the target is ${val.t}. dL/dy is the difference. What is it?`,
    v: `v is multiplied by h = ${show(val.h ?? 0)}. The gradient after it is ${show(
      grad.y ?? 0
    )}. What is dL/dv?`,
    w: `w is multiplied by x = ${val.x}. The gradient after it is ${show(grad.z ?? 0)}. What is dL/dw?`,
    b: `b is only added. The gradient after it is ${show(grad.z ?? 0)}. What is dL/db?`,
  };
  const text = (n.back ? asks : ask)[n.now];
  if (!text) return null;
  const near = [right + 1, right - 1, -right, right * 2, 0].map(show);
  return { ask: text, options: Live.choices(show(right), near), right: show(right) };
};
Backprop.random = () => ({
  x: String(Live.int(1, 3)),
  w: String(Live.one([-1, 1, 2])),
  b: String(Live.int(0, 2)),
  v: String(Live.int(1, 3)),
  t: String(Live.int(1, 6)),
});
