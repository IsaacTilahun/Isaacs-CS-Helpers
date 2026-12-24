/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
DynamicArray.live = (() => {
  const more = (k) => (raw) => ({ ...raw, n: String(+raw.n + k) });
  return {
    tip: "Switch between doubling and adding one slot, and compare the cost per append.",
    picks: [{ field: "rule", label: "When full", then: "end" }],
    buttons: [
      { t: "Append one", then: "new", do: more(1) },
      { t: "Append five", then: "new", do: more(5) },
      { t: "Empty it", then: "first", do: (raw) => ({ ...raw, n: "1" }) },
    ],
  };
})();
