/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Makefile.guess = (s, n, { next }) => {
  const isNew = n.now && n.now !== s.now && !n.building && n.why;
  return isNew
    ? {
        ask: `Does make have to build ${n.now}?`,
        options: ["Yes", "No"],
        right: next.caption.includes("Leave it alone") ? "No" : "Yes",
      }
    : null;
};
Makefile.random = () => ({ ...Makefile.presets[0].raw, edited: Live.one(["main.c", "list.c", "list.h"]) });
