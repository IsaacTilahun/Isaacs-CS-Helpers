/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Makefile.live = {
  // Another Makefile may not have the file that was edited, so start with a first build.
  picks: [{ field: "rules", fix: (raw) => ({ ...raw, edited: "new" }) }],
  buttons: [
    { t: "make", then: "start", do: (raw) => ({ ...raw, edited: "none" }) },
    { t: "make clean, then make", then: "start", do: (raw) => ({ ...raw, edited: "new" }) },
  ],
  hits: [
    {
      on: /^f-(.+)$/,
      says: "Edit this file, then run make",
      then: "start",
      when: (raw, m, s) => s.sources.includes(m[1]),
      do: (raw, { m }) => ({ ...raw, edited: m[1] }),
    },
  ],
  tip: "Click a file in the bottom row to edit it and run make. Pick Your own to write another Makefile.",
};
