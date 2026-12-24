/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Automata.live = (() => {
  const digits = (raw) => raw.machine === "thirds";
  const read = (j) => ({
    t: (raw) => `Read ${(digits(raw) ? "01" : "ab")[j]}`,
    then: "new",
    do: (raw, ctx) =>
      Live.grow(
        Automata,
        raw,
        ctx,
        { items: [...raw.text], make: (r, l) => ({ ...r, text: l.join("") }) },
        (digits(raw) ? "01" : "ab")[j]
      ),
  });
  return {
    picks: [
      {
        field: "machine",
        names: {
          thirds: "Divisible by 3",
          endsAb: "Ends in ab",
          thirdLast: "Third from the end",
          union: "With \u03b5",
        },
        fix: (r) => ({
          ...r,
          text: digits(r)
            ? r.text.replace(/a/g, "0").replace(/b/g, "1")
            : r.text.replace(/0/g, "a").replace(/1/g, "b"),
        }),
      },
    ],
    buttons: [read(0), read(1), { t: "Clear", then: "first", do: (raw) => ({ ...raw, text: "" }) }],
    tip: "Feed the machine one symbol at a time.",
  };
})();
