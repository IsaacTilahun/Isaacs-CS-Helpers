/* What you can press, click and drag in this topic. Options: kit/player.js. */
Exceptions.live = {
  picks: [
    { field: "thrown", label: "parse throws", names: { FileNotFoundException: "FileNotFound", IllegalArgumentException: "IllegalArgument", none: "nothing" } },
    { field: "load", label: "load catches", names: { none: "nothing", IOException: "IO", RuntimeException: "Runtime", Exception: "any" } },
    { field: "main", label: "main catches", names: { none: "nothing", IOException: "IO", RuntimeException: "Runtime", Exception: "any" } },
  ],
};
