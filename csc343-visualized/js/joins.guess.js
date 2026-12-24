/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Joins.guess = (s, n) => {
  if (n.i === null || n.j === null || (n.i === s.i && n.j === s.j)) return null;
  const show = (key) => key ?? "NULL";
  const l = n.left[n.i];
  const r = n.right[n.j];
  if (l.key !== null && r.key !== null && l.key !== r.key && (n.i + n.j) % 3) return null;
  return {
    ask: `Compare ${l.label} (${show(l.key)}) with ${r.label} (${show(r.key)}). Do they join?`,
    options: ["Yes", "No"],
    right: n.verdict === "match" ? "Yes" : "No",
    why: n.verdict === "unknown" ? "NULL never equals anything, not even NULL." : undefined,
  };
};
Joins.random = () => {
  const key = () => Live.one([1, 2, 3, "NULL"]);
  return {
    type: Live.one(["inner", "left"]),
    left: ["Tides", "Salt", "Glass"].map((title) => `${title} ${key()}`).join("\n"),
    right: "1 Okafor\n2 Lind\nNULL Anonymous",
  };
};
