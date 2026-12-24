/* The code on the left, registers and the stack on the right. */
CallStack.view = (s) => {
  const L = 24;
  const H = 16 + s.code.length * L;
  let c = "";
  s.code.forEach((l, i) => {
    const on = s.lines.includes(i + 1);
    c += Draw.cell({
      k: "bg" + i,
      x: 32,
      y: 4 + i * L,
      w: 300,
      h: L,
      cls: on ? "" : "plain",
      tone: on ? (s.stuck ? "error" : "active") : "",
    });
    c +=
      `<text data-k="t${i}" class="label mono small${on && !s.stuck ? " lit" : ""}" x="40" y="${
        4 + i * L + L / 2
      }" dy=".35em" style="white-space:pre">${Draw.esc(l)}</text>` +
      Draw.text({ x: 22, y: 4 + i * L + L / 2, t: i + 1, anchor: "end", cls: "small dim" });
  });
  const show = (k, v) => (v === null ? "?" : k === "ra" ? `line ${v}` : v);
  const regs = ["a0", "v0", "ra", "sp"].map((k) => [
    `$${k}`,
    { t: show(k, s.r[k]), tone: s.wrote.includes(k) ? "active" : "" },
  ]);
  let g = "";
  const slim = s.n > 4;
  const R = slim ? 34 : 62; // deep stacks get one line per frame
  s.stack.forEach((f, i) => {
    const y = 4 + i * R;
    const top = i === s.stack.length - 1;
    const ra = `$ra = ${f.ra === null ? "not saved" : `line ${f.ra}`}`;
    const a0 = `$a0 = ${f.a0}`;
    g += Draw.cell({
      k: "f" + f.addr,
      x: 48,
      y,
      w: 210,
      h: R - 6,
      t: slim ? `${ra}, ${a0}` : [ra, a0],
      tone: f.ra === null ? "error" : top ? "active" : "done",
    });
    g += Draw.text({
      k: "a" + f.addr,
      x: 40,
      y: slim ? y + 14 : y + 42,
      t: f.addr,
      anchor: "end",
      cls: "dim",
    });
  });
  if (!s.stack.length) g += Draw.text({ x: 0, y: 14, t: "empty", cls: "dim" });
  return (
    Draw.panel("", Draw.svg(336, H, c, { label: "Assembly code" }), { k: "code", w: 336 }) +
    `<div class="side" data-k="side">` +
    Draw.panel("", Draw.facts(regs), { k: "regs" }) +
    Draw.panel("Stack", Draw.svg(262, Math.max(5 * 62, (s.n + 1) * R) + 4, g, { label: "Stack frames" }), {
      k: "stack",
      note: "newest at the bottom",
    }) +
    `</div>`
  );
};
