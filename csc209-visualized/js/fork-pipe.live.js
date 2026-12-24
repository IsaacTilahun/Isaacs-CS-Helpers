/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
ForkPipe.live = {
  tip: "Leave a write end open and see who ends up waiting forever.",
  picks: [
    "program",
    { field: "childCloses", label: "Child closes write end" },
    { field: "parentCloses", label: "Parent closes write end" },
    "forks",
  ],
  types: [{ field: "message", size: 8 }],
};
