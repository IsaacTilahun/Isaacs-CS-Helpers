/* What you can press, click and drag in this topic. Options: kit/player.js. */
DynamicArray.live = (() => {
  const more = (k) => (raw) => (+raw.n >= 20 ? "Twenty items is all that fits here. Pick an example to start again." : { ...raw, n: String(Math.min(20, +raw.n + k)) });
  return {
    picks: [{ field: "rule", label: "When full", then: "end" }],
    buttons: [{ t: "Append one", then: "new", do: more(1) }, { t: "Append five", then: "new", do: more(5) }, { t: "Empty it", then: "first", do: (raw) => ({ ...raw, n: "1" }) }],
  };
})();
