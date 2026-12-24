/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
DynamicArray.guess = (s, n) => {
  if (n.copying && !s.copying)
    return {
      ask: `The array is full, with ${s.len} item${
        s.len === 1 ? "" : "s"
      }. How many must be copied to add one more?`,
      options: Live.choices(s.len, [0, 1, s.len + 1, s.len * 2]),
      right: s.len,
    };
  return null;
};
DynamicArray.random = () => ({ n: String(Live.int(6, 18)), rule: Live.one(["double", "two", "one"]) });
