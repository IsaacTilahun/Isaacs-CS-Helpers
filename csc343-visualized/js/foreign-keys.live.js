/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
ForeignKeys.live = {
  picks: ["book", "review"].map((f) => ({
    field: f,
    label: `${f} ON DELETE`,
    names: { restrict: "RESTRICT", cascade: "CASCADE", null: "SET NULL" },
    fix: (raw) => ({ ...raw, db: undefined }),
  })),
  buttons: [
    {
      t: "Put everything back",
      when: (raw) => !!raw.db,
      then: "first",
      do: (raw) => ({ ...raw, db: undefined, del: "1" }),
    },
  ],
  hits: [
    {
      on: /^author(\d)$/,
      says: "Delete this author",
      then: "start",
      do: (raw, { m, end }) => ({ ...raw, del: m[1], db: end.undone ? raw.db : end.db }),
    },
  ],
  tip: "Click an author to delete it. What is left stays, so you can delete another.",
};
