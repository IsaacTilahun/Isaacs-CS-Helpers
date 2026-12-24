/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Automata.live = (() => {
  const alphabet = (raw) => Automata.machineFor(raw).alphabet ?? "";
  /** The button for the j-th letter of the alphabet. */
  const read = (j) => ({
    t: (raw) => `Read ${alphabet(raw)[j]}`,
    then: "new",
    when: (raw) => j < alphabet(raw).length,
    do: (raw, ctx) =>
      Live.grow(
        Automata,
        raw,
        ctx,
        { items: [...raw.text], make: (r, l) => ({ ...r, text: l.join("") }) },
        alphabet(raw)[j]
      ),
  });
  /** Keep the word when switching machine, in the letters the new one knows. */
  const translate = (raw) => {
    const letters = alphabet(raw);
    const swap = { a: "0", b: "1", 0: "a", 1: "b" };
    const text = [...raw.text]
      .map((c) => (letters.includes(c) ? c : swap[c]))
      .filter((c) => letters.includes(c));
    return { ...raw, text: text.join("") };
  };
  return {
    picks: [
      {
        field: "machine",
        names: {
          thirds: "Divisible by 3",
          endsAb: "Ends in ab",
          thirdLast: "Third from the end",
          union: "With \u03b5",
          own: "Your own",
        },
        fix: translate,
      },
    ],
    buttons: [0, 1, 2, 3]
      .map(read)
      .concat({ t: "Clear", then: "first", do: (raw) => ({ ...raw, text: "" }) }),
    tip: "Feed the machine one letter at a time. Pick Your own to build another machine.",
  };
})();
