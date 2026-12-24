/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Makefile.live = {
  picks: ["rules"],
  buttons: [
    { t: "make", then: "start", do: (raw) => ({ ...raw, edited: "none" }) },
    { t: "make clean, then make", then: "start", do: (raw) => ({ ...raw, edited: "new" }) },
  ],
  hits: [
    {
      on: /^(main\.c|list\.h|list\.c)$/,
      says: "Edit this file, then run make",
      then: "start",
      do: (raw, { m }) => ({ ...raw, edited: m[1] }),
    },
  ],
  tip: "Click a source file to edit it and run make.",
};
