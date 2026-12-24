/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Huffman.guess = (s, n) => {
  if (n.pick.length === 2 && s.pick.length !== 2 && s.forest.length > 2) {
    const name = (node) => (node.c ? `${node.c} (${node.n})` : `the group (${node.n})`);
    const of = (ids) => ids.map((id) => name(n.nodes[id])).join(" and ");
    const right = of(n.pick);
    const others = s.forest.filter((id) => !n.pick.includes(id));
    const wrong = others.slice(0, 2).flatMap((id) => [of([n.pick[0], id]), of([id, n.pick[1]])]);
    if (others.some((id) => n.nodes[id].n === n.nodes[n.pick[1]].n)) return null;
    const names = s.forest.map((id) => name(n.nodes[id]));
    if (new Set(names).size < names.length) return null;
    return { ask: "Which two are joined next?", options: Live.choices(right, [...new Set(wrong)]), right };
  }
  return null;
};
Huffman.random = () => ({
  text: ["mississippi", "banana split", "abracadabra", "teeth and feet", "hello world"].at(Live.int(0, 4)),
});
