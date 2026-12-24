/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
GroupBy.guess = (s, n) => {
  if (n.clause === "GROUP BY" && s.clause !== "GROUP BY") {
    const right = n.groups.length;
    return {
      ask: `The ${n.rows.length} rows are grouped next. How many groups will there be?`,
      options: Live.choices(
        right,
        [right + 1, right - 1, n.rows.length, 1].filter((v) => v > 0)
      ),
      right,
    };
  }
  if (n.clause === "WHERE" && s.clause === "FROM") {
    const right = n.rows.length - n.drop.length;
    return {
      ask: `WHERE checks each of the ${n.rows.length} rows. How many are left?`,
      options: Live.choices(
        right,
        [right + 1, right - 1, n.rows.length].filter((v) => v >= 0)
      ),
      right,
    };
  }
  if (n.clause === "HAVING" && s.clause === "GROUP BY") {
    const right = n.groups.length - n.gone.length;
    return {
      ask: `HAVING checks the ${n.groups.length} groups. How many are left?`,
      options: Live.choices(
        right,
        [right + 1, right - 1, n.groups.length].filter((v) => v >= 0)
      ),
      right,
    };
  }
  if (n.clause === "SELECT" && s.clause !== "SELECT") {
    const right = n.out.length;
    return {
      ask: "SELECT runs last. How many rows will the answer have?",
      options: Live.choices(
        right,
        [n.rows.length, right + 1, right - 1].filter((v) => v >= 0)
      ),
      right,
    };
  }
  return null;
};
GroupBy.random = () => ({
  min: Live.one(["", "50", "65", "80"]),
  by: Live.one(["course", "name"]),
  count: Live.one(["", "2"]),
  table:
    ["Ana", "Bo", "Cy", "Di"]
      .flatMap((name) =>
        ["263", "343"]
          .filter(() => Math.random() < 0.7)
          .map((course) => `${name} ${course} ${Live.int(45, 95)}`)
      )
      .join("\n") || "Ana 263 85",
});
