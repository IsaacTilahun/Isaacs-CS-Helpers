/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Journaling.guess = (s, n, { next }) => {
  if (n.end && !s.end && n.ok !== undefined)
    return {
      ask: n.journal
        ? "The computer starts again. Do the files agree with each other?"
        : "The computer starts again. Is the disk still consistent?",
      options: ["Yes, everything agrees", "No, something is wrong"],
      right: n.ok ? "Yes, everything agrees" : "No, something is wrong",
    };
  if (/no commit mark/.test(next.caption) || /commit mark/.test(next.caption))
    return {
      ask: "On restart, the system reads the journal. What does it do with this note?",
      options: ["Do the change again", "Throw it away"],
      right: s.log.commit ? "Do the change again" : "Throw it away",
    };
  return null;
};
Journaling.random = () => ({ mode: Live.one(["plain", "journal"]), crash: String(Live.int(1, 5)) });
