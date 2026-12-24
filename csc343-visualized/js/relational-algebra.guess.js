/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
RelationalAlgebra.guess = (s, n) => {
  if (n.now === null || n.now === s.now || !n.inputs.length) return null;
  const { op } = n.nodes[n.now];
  const right = n.result.rows.length;
  const sizes = n.inputs.map((table) => table.rows.length);
  const names = {
    select: "σ keeps only the rows that match",
    project: "π keeps only some columns",
    join: "⋈ pairs up the rows that agree",
  };
  if (!names[op]) return null;
  return {
    ask: `${names[op]}. ${
      op === "join" ? `The tables have ${sizes.join(" and ")} rows` : `There are ${sizes[0]} rows now`
    }. How many come out?`,
    options: Live.choices(
      right,
      [...sizes, sizes.reduce((a, b) => a * b, 1), right + 1, right - 1].filter((count) => count >= 0)
    ),
    right,
  };
};
RelationalAlgebra.random = () => ({
  ...RelationalAlgebra.presets[0].raw,
  query: "best",
  min: String(Live.int(60, 92)),
});
