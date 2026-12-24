/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
CallStack.guess = (s, n, { next }) => {
  if (n.r.v0 !== null && n.r.v0 !== s.r.v0 && /^Back in fact/.test(next.caption)) {
    const inside = +next.caption.match(/fact\((\d+)\)/)[1];
    return {
      ask: `Next we are back in fact(${inside}), and $v0 holds ${s.r.v0}. What will $v0 become?`,
      options: Live.choices(n.r.v0, [inside + s.r.v0, s.r.v0, inside, n.r.v0 + 1]),
      right: n.r.v0,
    };
  }
  if (n.wrote.includes("ra") && s.stack.length && /^Call fact/.test(next.caption))
    return {
      ask: "The function calls itself next. What happens to the value in $ra?",
      options: ["It stays the same", "It is overwritten"],
      right: "It is overwritten",
    };
  if (n.r.sp < s.r.sp)
    return {
      ask: `$sp is ${s.r.sp}. The function needs 8 bytes on the stack. What does $sp become?`,
      options: [s.r.sp - 8, s.r.sp, s.r.sp + 8],
      right: s.r.sp - 8,
      why: "The stack grows towards smaller addresses.",
    };
  return null;
};
CallStack.random = () => ({ n: String(Live.int(1, 5)), save: "yes" });
