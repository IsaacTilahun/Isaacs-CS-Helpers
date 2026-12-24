/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
MemoryModel.guess = (s, n) => {
  const list = (items) => `[${items.map((item) => item?.ref ?? item).join(", ")}]`;
  if (n.out && n.out !== s.out)
    return {
      ask: `What does ${n.code} show?`,
      options: Live.choices(
        n.out,
        s.objs
          .flatMap(({ items }) => [list(items), list(items.slice(0, -1))])
          .filter((text) => !text.includes("id"))
      ),
      right: n.out,
    };
  const namesAValue = /^\w+ = (?!\[\d)/.test(n.code) && n.code !== s.code;
  if (namesAValue && s.objs.length) {
    const count = n.objs.length;
    return {
      ask: `The next line is ${n.code}. How many lists are there after it?`,
      options: [count - 1, count, count + 1].filter(Boolean),
      right: count,
    };
  }
  return null;
};
