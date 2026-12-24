/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
GitBranches.live = (() => {
  const run = (op, arg) => (raw, ctx) =>
    arg || ctx.x
      ? Live.grow(
          GitBranches,
          raw,
          ctx,
          { items: Live.rows(raw.commands), make: (r, l) => ({ ...r, commands: l.join("\n") }) },
          `${op} ${arg || ctx.x}`
        )
      : "Type a file name or a branch name first.";
  return {
    box: { label: "File or branch", value: "login", size: 6 },
    buttons: ["commit", "branch", "checkout", "merge"].map((op) => ({
      t: `git ${op}`,
      then: "new",
      do: run(op),
    })),
    hits: [
      {
        on: /^b-(.+)$/,
        says: "Check out",
        then: "new",
        do: (raw, ctx) => run("checkout", ctx.m[1])(raw, ctx),
      },
    ],
    tip: "Click a branch name in the drawing to check it out.",
  };
})();
