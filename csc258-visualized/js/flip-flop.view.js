/* A timing diagram: four signals against time. */
FlipFlop.view = (s) => {
  const X = 112;
  const U = 50;
  const W = X + s.length * U + 40;
  const ROW = 72;
  const rows = [
    ["clock", "Clock"],
    ["D", "Input D"],
    ["latch", "Latch"],
    ["flop", "Flip-flop"],
  ];
  let g = "";
  // A faint column for every rising edge.
  for (let t = 1.5; t < s.length; t += 4)
    g += `<path d="M${X + t * U} 8V${rows.length * ROW}" stroke="var(--line)" stroke-dasharray="4 5"/>`;
  rows.forEach(([k, name], i) => {
    const y = (v) => 18 + i * ROW + (v ? 0 : 36);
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
  return Draw.pic(W, rows.length * ROW + 6, g, "Timing diagram", 0.8);
};
