/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Exceptions.live = {
  tip: "Change what each method catches and guess where the exception will stop.",
  picks: [
    {
      field: "thrown",
      label: "parse throws",
      names: {
        FileNotFoundException: "FileNotFound",
        IllegalArgumentException: "IllegalArgument",
        none: "nothing",
      },
    },
    {
      field: "load",
      label: "load catches",
      names: { none: "nothing", IOException: "IO", RuntimeException: "Runtime", Exception: "any" },
    },
    {
      field: "main",
      label: "main catches",
      names: { none: "nothing", IOException: "IO", RuntimeException: "Runtime", Exception: "any" },
    },
  ],
};
