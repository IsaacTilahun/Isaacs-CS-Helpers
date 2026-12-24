/* What you can press, click and drag in this topic. Options: kit/player.js. */
Decorator.live = {
  buttons: ["Milk", "Sugar", "Cream"].map((x) => ({ t: `Add ${x}`, then: "new", do: (raw) => (Live.words(raw.extras).length > 3 ? "Four extras is all that fits here. Click a layer to remove it." : { ...raw, extras: `${raw.extras} ${x}`.trim() }) })),
  tail: 0,
  hits: [{ on: /^l([1-9])$/, says: "Remove this layer", then: "start", do: (raw, { m }) => ({ ...raw, extras: Live.without(Live.words(raw.extras), m[1] - 1).join(" ") }) }],
  tip: "Click a layer to take it off.",
};
