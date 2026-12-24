/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Adder.guess = (s, n) => {
  if (n.mode === "ripple") {
    if (n.at === null || n.at === s.at) return null;
    const bit = (value) => (value >> n.at) & 1;
    const total = bit(n.x) + bit(n.y) + n.c[n.at];
    return {
      ask: `Bit ${n.at} gets ${bit(n.x)}, ${bit(n.y)} and a carry of ${n.c[n.at]}. What comes out?`,
      options: ["Sum 0, carry 0", "Sum 1, carry 0", "Sum 0, carry 1", "Sum 1, carry 1"],
      right: `Sum ${total % 2}, carry ${total > 1 ? 1 : 0}`,
    };
  }
  if (!n.gate || n.gate === s.gate) return null;
  const { a, b, cin, p, g, h } = n.v;
  const [name, one, two] = {
    xor1: ["The first XOR", a, b],
    and1: ["The first AND", a, b],
    xor2: ["The second XOR", p, cin],
    and2: ["The second AND", p, cin],
    or: ["The OR", g, h],
  }[n.gate];
  return {
    ask: `${name} gets ${one} and ${two}. What comes out?`,
    options: ["0", "1"],
    right: n.v[n.fresh[0]],
  };
};
Adder.random = () => ({
  ...Adder.presets[0].raw,
  mode: Live.one(["full", "ripple"]),
  a: String(Live.int(0, 1)),
  b: String(Live.int(0, 1)),
  cin: String(Live.int(0, 1)),
  x: String(Live.int(1, 15)),
  y: String(Live.int(1, 15)),
});
