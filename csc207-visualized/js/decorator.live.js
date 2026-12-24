/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Decorator.live = {
  box: { label: "Your own extra", value: "Caramel=1.25", size: 9 },
  buttons: [
    {
      t: "Add it",
      then: "new",
      do: (raw, { x }) =>
        x
          ? { ...raw, extras: `${raw.extras} ${x.replace(/\s*[=:]\s*|\s+/g, "=")}`.trim() }
          : "Type a name and a price, like Caramel=1.25",
    },
    ...["Milk", "Sugar", "Cream"].map((x) => ({
      t: `Add ${x}`,
      then: "new",
      do: (raw) => ({ ...raw, extras: `${raw.extras} ${x}`.trim() }),
    })),
  ],
  tail: 0,
  hits: [
    {
      on: /^l([1-9]\d*)$/,
      says: "Remove this layer",
      then: "start",
      do: (raw, { m }) => ({ ...raw, extras: Live.without(Live.words(raw.extras), m[1] - 1).join(" ") }),
    },
  ],
  tip: "Invent an extra, give it a price, and wrap the coffee in it. Click a layer to take it off.",
};
