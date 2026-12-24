/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
CStrings.guess = (s, n, { i }) => {
  const word = s.src.filter((letter) => letter).join("");
  if (i === 0)
    return {
      ask: `Does "${word}" fit in dest?`,
      options: ["Yes", "No"],
      right: s.src.length <= s.size ? "Yes" : "No",
      why: `It needs ${s.src.length} bytes and dest has ${s.size}.`,
    };
  if (n.printed !== null && s.printed === null)
    return {
      ask: 'What does printf("%s", dest) print?',
      options: Live.choices(`"${n.printed}"`, [
        `"${word}"`,
        `"${word.slice(0, s.size)}"`,
        `"${word.slice(0, -1)}"`,
        "Nothing",
      ]),
      right: `"${n.printed}"`,
    };
  return null;
};
CStrings.random = () => ({
  text: Live.one(["cat", "horse", "kitten", "elephant", "toad", "rabbit"]),
  size: String(Live.int(4, 7)),
  call: Live.one(["strcpy", "strncpy"]),
});
