/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Pointers.guess = (s, n, { next }) => {
  const text = next.caption;
  const moved = text.match(/^(One int|\d+ ints) (forward|back).*from (0x\w+) to (0x\w+)/);
  const hex = (address) => `0x${address.toString(16)}`;
  if (moved) {
    const [, , , from, to] = moved;
    const step = (parseInt(to, 16) - parseInt(from, 16)) / 4;
    const start = parseInt(from, 16);
    return {
      ask: `p holds ${from}. What will it hold next, after moving ${
        step > 0 ? "forward" : "back"
      } by ${Math.abs(step)}?`,
      options: Live.choices(to, [hex(start + step), hex(start), hex(start + step * 8)]),
      right: to,
    };
  }
  if (/^p \+ 2 means/.test(text))
    return {
      ask: "p = p + 2 comes next. How far does the address go up?",
      options: ["2", "4", "8"],
      right: "8",
    };
  if (/^Subtracting two pointers/.test(text))
    return { ask: "p - a comes next. What does it give?", options: ["2", "8", "An address"], right: "2" };
  if (/^free gives|^Free the block/.test(text))
    return {
      ask: "free(p) comes next. What does p hold afterwards?",
      options: ["NULL", "The same address", "0"],
      right: "The same address",
    };
  if (/^greet returns/.test(text))
    return {
      ask: "greet returns next. What happens to its block on the heap?",
      options: ["It is freed", "It stays reserved"],
      right: "It stays reserved",
    };
  if (/^make's frame is gone/.test(text))
    return {
      ask: "make has returned. Does n still exist?",
      options: ["Yes, p points at it", "No, its frame is gone"],
      right: "No, its frame is gone",
    };
  if (/^The program prints/.test(text))
    return {
      ask: "r's block should hold 8. What does the program print?",
      options: ["1", "5", "8"],
      right: text.match(/prints (\d+)/)[1],
    };
  return null;
};
Pointers.random = () => {
  const example = Live.one(Pointers.presets).raw;
  return example.program === "own"
    ? { ...example, ops: Live.one(["p++", "p++\np++", "p = p + 3", "p = p + 2\np--"]) }
    : example;
};
