/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
MemoryModel.live = (() => {
  const add = (line) => ({
    t: typeof line === "string" ? line : (raw) => line(next(raw)),
    then: "new",
    do: (raw) => ({
      ...raw,
      lines: [
        ...(raw.lines ? Live.rows(raw.lines) : ["a = [1, 2]"]),
        typeof line === "string" ? line : line(next(raw)),
      ].join("\n"),
    }),
  });
  const next = (raw) =>
    3 + (raw.lines ? Live.rows(raw.lines).filter((l) => /append|\[0\]/.test(l)).length : 0);
  return {
    buttons: [
      add("b = a"),
      add("b = a[:]"),
      add((n) => `a.append(${n})`),
      add((n) => `b.append(${n})`),
      add((n) => `a = [${n + 4}]`),
    ],
    tail: 0,
    tip: "Press a line to run it next. Your program starts with a = [1, 2].",
  };
})();
