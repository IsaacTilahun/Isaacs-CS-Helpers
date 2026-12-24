/* A timing diagram: four signals against time. */
/** Where time 0 is, and the width of one unit. The live controls need them to find a click. */
FlipFlop.scale = (length) => ({ X: 96, U: Math.max(28, Math.min(50, 360 / length)) });

FlipFlop.view = (s) => {
  const { X, U } = FlipFlop.scale(s.length);
  const W = X + s.length * U + 28;
  const ROW = 72;
  const rows = [
    ["clock", "Clock"],
    ["D", "Input D"],
    ["latch", "Latch Q"],
    ["flop", "Flip-flop Q"],
  ];
  let g = "";
  // A faint column for every rising edge.
  for (let t = 1.5; t < s.length; t += 4)
    g += `<path d="M${X + t * U} 8V${rows.length * ROW}" stroke="var(--line)" stroke-dasharray="4 5"/>`;
  // The clock and the input are known from the start, so show them in grey.
  const toCome = {
    clock: s.edges.map((t, i) => [t, 1 - (i % 2)]),
    D: s.d.map((bit, t) => [t, bit]),
  };
  rows.forEach(([k, name], i) => {
    const y = (v) => 18 + i * ROW + (v ? 0 : 36);
    if (toCome[k]) {
      const path = toCome[k].map(([t, v]) => `H${X + t * U}V${y(v)}`).join("");
      g += `<path d="M${X} ${y(k === "D" ? s.d[0] : 0)}${path}H${
        X + s.length * U
      }" fill="none" stroke="var(--line)" stroke-width="2"/>`;
    }
    g += Draw.text({ x: 0, y: i * ROW + 36, t: name, cls: "big", tone: s.hot.includes(k) ? "active" : "" });
    let p = `M${X} ${y(s.line[k][0][1])}`;
    for (const [t, v] of s.line[k].slice(1)) p += `H${X + t * U}V${y(v)}`;
    p += `H${X + s.time * U}`;
    const hot = s.hot.includes(k);
    g += `<path d="${p}" fill="none" stroke="${hot ? "var(--strong)" : "var(--ink)"}" stroke-width="${
      hot ? 4 : 2.5
    }"/>`;
    g += Draw.text({
      k: "v" + k,
      x: X + s.time * U + 10,
      y: y(s.v[k]),
      t: s.v[k],
      cls: "big",
      tone: hot ? "active" : "",
    });
  });
  return Draw.pic(W, rows.length * ROW + 6, g, "Timing diagram");
};
