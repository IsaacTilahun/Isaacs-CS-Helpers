/* The class hierarchy, with the variable's type and the object's class marked. */
DynamicDispatch.view = (s) => {
  const X = 134;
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
      cls: here ? "round here" : "round",
      tone: Draw.tone({
        error: here && s.error,
        active: s.found === c.name && s.phase === "run",
        done: s.found === c.name,
      }),
    });
    const lit = here && !s.error && s.found && s.phase === "run" ? " lit" : "";
    g += Draw.text({ x: X + w / 2, y: y + 20, t: c.name, anchor: "middle", cls: "big" + lit });
    DynamicDispatch.METHODS.forEach((m, j) => {
      const isWritten = s.has.includes(`${c.name}.${m}`);
      g += Draw.cell({
        k: `${c.name}.${m}`,
        x: X + 5 + j * 74,
        y: y + 38,
        w: 72,
        h: 30,
        t: isWritten ? `${m}()` : "\u2013",
        cls: `mono small${isWritten ? "" : " loose"}`,
        tone: Draw.tone({ mute: !isWritten, active: m === s.method && here && s.found === c.name }),
      });
    });
    if (c.name === s.type)
      g +=
        Draw.text({
          x: X - 29,
          y: y + 38,
          t: "variable's type",
          anchor: "end",
          tone: s.phase === "compile" ? "active" : "",
        }) +
        Draw.edge({
          k: "vt",
          x1: X - 26,
          y1: y + 38,
          x2: X - 3,
          y2: y + 38,
          arrow: true,
          tone: s.phase === "compile" ? "active" : "",
        });
    if (c.name === s.made)
      g +=
        Draw.text({
          x: X + w + 29,
          y: y + 38,
          t: "object's class",
          tone: s.phase === "run" ? "active" : "",
        }) +
        Draw.edge({
          k: "oc",
          x1: X + w + 26,
          y1: y + 38,
          x2: X + w + 3,
          y2: y + 38,
          arrow: true,
          tone: s.phase === "run" ? "active" : "",
        });
  });
  // If the object fits the variable, a mistake must be in the call.
  const fits = DynamicDispatch.chain(s.made).includes(s.type);
  const code = [`${s.type} a = new ${s.made}();`, `a.${s.method}();`];
  return (
    Draw.panel(
      "",
      Draw.chips(
        code.map((t, i) => ({
          k: "l" + i,
          t,
          tone: s.error && (i === 0) === !fits ? "error" : "",
        }))
      ),
      { k: "code", w: 2000 }
    ) + Draw.pic(492, 316, e + g, "Class hierarchy")
  );
};
