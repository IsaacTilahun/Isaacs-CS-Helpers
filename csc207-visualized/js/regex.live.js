/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Regex.live = {
  types: [
    { field: "pattern", size: 9 },
    { field: "text", size: 10 },
  ],
  buttons: [{ t: "Show the search", then: "start", do: (raw) => ({ ...raw }) }],
  tip: "Type in either box. The match updates as you type.",
};
