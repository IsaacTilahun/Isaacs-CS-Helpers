/* Build a Huffman tree by joining the two rarest groups. */
const Huffman = (VISUALIZATIONS.Huffman = (() => ({
  colours: { active: "The two being joined", done: "Has its code" },
  pseudocode: [
    "make a leaf for every letter",
    "while there is more than one tree:",
    "  take the two trees with the smallest counts",
    "  join them; the new count is the sum",
    "read each code on the way down: left is 0, right is 1",
  ],
  fields: [
    { name: "text", label: "Text", type: "text", hint: "Any text with at least 2 different characters." },
  ],
  presets: [
    { label: "banana", raw: { text: "banana" } },
    { label: "mississippi", raw: { text: "mississippi" } },
    { label: "One very common letter", raw: { text: "aaaaaaaaaaaabbbccde" } },
    { label: "All equally common", raw: { text: "abcdefgh" } },
  ],
  parseInput(raw) {
    const text = String(raw.text ?? "").trim();
    const kinds = new Set(text).size;
    if (text.length > 500) return { ok: false, error: Parse.over(text.length, 500, "characters") };
    if (kinds > 30) return { ok: false, error: Parse.over(kinds, 30, "different characters") };
    return kinds >= 2
      ? { ok: true, input: { text } }
      : { ok: false, error: "Use at least 2 different characters." };
  },
  generateSteps({ text }) {
    const show = (c) => (c === " " ? "\u2423" : c);
    const letters = [...new Set(text)].sort();
    const nodes = letters.map((c, i) => ({
      id: i,
      c: show(c),
      n: [...text].filter((x) => x === c).length,
      kids: [],
    }));
    let forest = nodes.map((q) => q.id);
    let pick = [];
    let codes = null;
    const { steps, say } = Track(() => ({
      nodes,
      forest,
      pick,
      codes,
      text,
      bits: codes ? codes.reduce((t, c) => t + c.n * c.code.length, 0) : null,
    }));
    const by = (a, b) => nodes[a].n - nodes[b].n || a - b;
    const name = (id) =>
      nodes[id].kids.length ? `the group with ${nodes[id].n}` : `${nodes[id].c} (${nodes[id].n})`;
    say(`Count the letters. Common ones should get short codes, and rare ones can have long codes.`, {}, 1);
    while (forest.length > 1) {
      const [a, b] = [...forest].sort(by);
      pick = [a, b];
      say(`The two smallest are ${name(a)} and ${name(b)}.`, {}, 3);
      const q = { id: nodes.length, c: "", n: nodes[a].n + nodes[b].n, kids: [a, b] };
      nodes.push(q);
      forest = forest.filter((x) => x !== b).map((x) => (x === a ? q.id : x));
      pick = [q.id];
      say(
        `Join them into one group with ${nodes[a].n} + ${nodes[b].n} = ${q.n}. ${
          forest.length > 1 ? "It takes part like any other letter from now on." : "Only one tree is left."
        }`,
        {},
        4
      );
    }
    pick = [];
    codes = [];
    const walk = (id, code) =>
      nodes[id].kids.length
        ? nodes[id].kids.forEach((k, i) => walk(k, code + i))
        : codes.push({ c: nodes[id].c, n: nodes[id].n, code });
    walk(forest[0], "");
    codes.sort((a, b) => a.code.length - b.code.length || (a.code < b.code ? -1 : 1));
    const bits = codes.reduce((t, c) => t + c.n * c.code.length, 0);
    const flat = Math.ceil(Math.log2(letters.length)) * text.length;
    say(
      `Read the codes from the top: left is 0, right is 1. The text needs ${bits} bits. Codes of equal length would need ${flat}.${
        bits === flat ? " No gain here." : ""
      }`,
      {},
      5
    );
    return steps;
  },
}))());
