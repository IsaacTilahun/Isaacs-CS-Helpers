/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
ForeignKeys.guess = (s, n, { next }) => {
  const asked = next.caption.match(
    /^(.+?) points? there\. The rule on (\w+) is ON DELETE (CASCADE|SET NULL|RESTRICT)/
  );
  if (!asked) return null;
  const [, rows, table, rule] = asked;
  const options = {
    CASCADE: "Deleted too",
    "SET NULL": "Kept, but pointing at nothing",
    RESTRICT: "Kept, and the delete is refused",
  };
  return {
    ask: `${rows} point${
      / and /.test(rows) ? "" : "s"
    } at a row being deleted. The rule on ${table} is ${rule}. What happens to ${
      / and /.test(rows) ? "them" : "it"
    }?`,
    options: Object.values(options),
    right: options[rule],
  };
};
ForeignKeys.random = () => {
  const rule = () => Live.one(["cascade", "null", "restrict"]);
  return { del: Live.one(["1", "2"]), book: rule(), review: rule() };
};
