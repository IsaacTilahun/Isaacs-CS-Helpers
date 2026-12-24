/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Regex.guess = (s, n, { next }) => {
  const isTest = n.tok !== null && / fits "| needs |^No characters| is not one of /.test(next.caption);
  if (!isTest) return null;
  const at = n.bad ? n.pos : n.tok === 0 ? n.from : s.pos;
  const letter = s.text[at];
  return {
    ask: `Does ${n.tokens[n.tok].replace(/(?<=.)[+*?]$/, "")} fit ${
      letter === undefined ? "the end of the text" : `"${letter}"`
    }?`,
    options: ["Yes", "No"],
    right: n.bad ? "No" : "Yes",
  };
};
