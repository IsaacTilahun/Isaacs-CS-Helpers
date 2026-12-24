/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
DynamicDispatch.live = {
  picks: [
    { field: "type", label: "Variable" },
    { field: "made", label: "Object" },
    { field: "method", label: "Call" },
  ],
  hits: [
    {
      on: /^(\w+\.\w+)$/,
      says: "Add this method to the class, or remove it",
      then: "start",
      do: (raw, { m }) => ({ ...raw, has: Live.toggle(Live.words(raw.has), m[1]).join(" ") }),
    },
    {
      on: /^(Animal|Dog|Puppy)$/,
      says: "Make the object this class",
      then: "start",
      do: (raw, { m }) => ({ ...raw, made: m[1] }),
    },
  ],
  tip: "Click a method to add it to a class or take it away, then see which one runs. Click a class name to make the object one of those.",
};
