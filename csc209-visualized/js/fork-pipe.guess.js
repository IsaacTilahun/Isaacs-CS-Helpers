/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
ForkPipe.guess = (s, n, { next }) => {
  if (s.program === "forks") {
    const reached = next.caption.match(/^Process 100 reaches fork number (\d+)/);
    if (!reached) return null;
    const count = 2 ** reached[1];
    return {
      ask: `Every process now runs fork number ${reached[1]}. How many processes will there be then?`,
      options: Live.choices(count, [+reached[1] + 1, count / 2 + 1, count * 2]),
      right: count,
    };
  }
  if (!s.child && n.child)
    return {
      ask: "fork comes next. How many descriptors will be open for writing to the pipe?",
      options: ["1", "2", "4"],
      right: "2",
    };
  if (n.stuck || /returns 0/.test(next.caption))
    return {
      ask: "The pipe is empty and the child reads again. What does read do?",
      options: ["It waits forever", "It returns 0: end of file"],
      right: n.stuck || /read blocks/.test(next.caption) ? "It waits forever" : "It returns 0: end of file",
    };
  if (/kernel assumes more/.test(next.caption))
    return {
      ask: "The pipe is empty and the child reads again. What does read do?",
      options: ["It waits", "It returns 0: end of file"],
      right: "It waits",
    };
  if (s.buffer === "" && /so data may still come/.test(next.caption))
    return {
      ask: "The child reads from the empty pipe. What does read do?",
      options: ["It waits", "It returns 0: end of file"],
      right: "It waits",
    };
  return null;
};
