/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Signals.live = (() => {
  const last = (raw) => Signals.PROGRAMS[raw.setup].length - 1;
  const keep = (raw) => ({
    ...raw,
    after:
      Live.words(raw.after)
        .filter((n) => +n <= last(raw))
        .join(" ") || "2",
  });
  return {
    picks: [{ field: "setup", label: "Program", fix: keep }, "signal"],
    hits: [
      {
        on: /^c(\d+)$/,
        says: "Send the signal after this line",
        then: "start",
        do: (raw, { m }) => {
          const n = String(+m[1] + 1);
          const list = Live.toggle(Live.words(raw.after), n);
          if (+n > last(raw)) return "The program has ended by then.";
          return list.length
            ? { ...raw, after: list.sort().join(" ") }
            : "Send at least one signal. Click another line first.";
        },
      },
    ],
    tip: "Click a line to send a signal right after it. Click it again to take that signal back.",
  };
})();
