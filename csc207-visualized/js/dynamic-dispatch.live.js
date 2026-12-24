/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
DynamicDispatch.live = {
  picks: [
    { field: "type", label: "Variable" },
    { field: "made", label: "Object" },
    { field: "method", label: "Call" },
  ],
  hits: [
    {
      on: /^(Animal|Dog|Puppy)$/,
      says: "Make the object this class",
      then: "start",
      do: (raw, { m }) => ({ ...raw, made: m[1] }),
    },
  ],
  tip: "Click a class to make the object one of those.",
};
