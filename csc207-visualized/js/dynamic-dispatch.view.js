/* The class hierarchy, with the variable's type and the object's class marked. */
DynamicDispatch.view = (s) => {
  const X = 190;
  const w = 230;
  const H = 112;
  let e = "";
  let g = "";
  DynamicDispatch.CLASSES.forEach((c, i) => {
    const y = 8 + i * H;
    const here = s.at === c.name;
    if (i) e += Draw.edge({ k: "up" + i, x1: X + w / 2, y1: y, x2: X + w / 2, y2: y - H + 78, arrow: true });
    g += Draw.cell({
      k: c.name,
      x: X,
      y,
      w,
      h: 76,
      cls: "round",
      tone: Draw.tone({ error: here && s.error, active: here && s.found && s.phase === "run", done: here }),
    });
    const lit = here && !s.error && s.found && s.phase === "run" ? " lit" : "";
    g += Draw.text({ x: X + w / 2, y: y + 20, t: c.name, anchor: "middle", cls: "big" + lit });
    Object.keys(c.methods).forEach(
      (m, j) =>
        (g += Draw.text({
          x: X + (j + 0.5) * (w / Object.keys(c.methods).length),
          y: y + 52,
          t: m + "()",
          anchor: "middle",
          cls: "mono small" + lit,
          tone: m === s.method && !lit ? "active" : "",
        }))
    );
    if (c.name === s.type)
      g +=
        Draw.text({
          x: X - 34,
          y: y + 38,
          t: "variable's type",
          anchor: "end",
          tone: s.phase === "compile" ? "active" : "",
        }) +
        Draw.edge({
          k: "vt",
          x1: X - 30,
          y1: y + 38,
          x2: X - 3,
          y2: y + 38,
          arrow: true,
          tone: s.phase === "compile" ? "active" : "",
        });
    if (c.name === s.made)
      g +=
        Draw.text({
          x: X + w + 34,
          y: y + 38,
          t: "object's class",
          tone: s.phase === "run" ? "active" : "",
        }) +
        Draw.edge({
          k: "oc",
          x1: X + w + 30,
          y1: y + 38,
          x2: X + w + 3,
          y2: y + 38,
          arrow: true,
          tone: s.phase === "run" ? "active" : "",
        });
  });
  const code = [`${s.type} a = new ${s.made}();`, `a.${s.method}();`];
  return (
    Draw.panel(
      "",
      Draw.chips(
        code.map((t, i) => ({
          k: "l" + i,
          t,
          tone: s.error && s.at !== null && (i === 0) === !steps(s) ? "error" : "",
        }))
      ),
      { k: "code", w: 2000 }
    ) + Draw.pic(570, 316, e + g, "Class hierarchy", 0.62)
  );
  /* Was the assignment fine? If so, a failure is about the call. */
  function steps(st) {
    const up = (n) => (n ? [n, ...up(DynamicDispatch.CLASSES.find((c) => c.name === n).parent)] : []);
    return up(st.made).includes(st.type);
  }
};
