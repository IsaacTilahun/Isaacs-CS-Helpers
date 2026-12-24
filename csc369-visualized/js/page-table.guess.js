/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
PageTable.guess = (s, n) => {
  if (s.phase === "split" && n.phase !== "split")
    return {
      ask: "Look the page up in the TLB. Is it there?",
      options: ["Hit", "Miss"],
      right: n.phase === "tlb-hit" ? "Hit" : "Miss",
    };
  if (n.phase === "physical" && n.now === 0)
    return {
      ask: `The page is in frame ${n.frame}, and the offset is ${n.address.offset}. How is the real address made?`,
      options: ["Frame then offset", "Page then offset", "Frame plus page"],
      right: "Frame then offset",
      why: "Only the page number changes. The offset stays the same.",
    };
  return null;
};
PageTable.random = () => {
  const pages = Live.distinct(3, 0, 7);
  return {
    addresses: Array.from(
      { length: 5 },
      () => `0x${(Live.one(pages) * 64 + 4 * Live.int(0, 15)).toString(16).toUpperCase().padStart(3, "0")}`
    ).join(" "),
  };
};
