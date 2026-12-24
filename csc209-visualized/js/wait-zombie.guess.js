/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
WaitZombie.guess = (s, n) => {
  if (s.st.C === "running" && n.st.C !== "running")
    return {
      ask: "The child exits next. What becomes of it?",
      options: ["It stays as a zombie", "It is removed at once"],
      right: n.st.C === "zombie" ? "It stays as a zombie" : "It is removed at once",
    };
  if (s.st.C === "zombie" && n.st.C === "gone")
    return {
      ask: `The parent ${
        n.st.P === "gone" ? "exits without waiting" : "calls wait"
      } next. What happens to the zombie?`,
      options: ["It is removed", "It stays forever"],
      right: "It is removed",
    };
  if (n.st.P === "gone" && s.st.C === "running")
    return {
      ask: "The parent exits first. What happens to the child?",
      options: ["It is killed too", "init adopts it", "It becomes a zombie"],
      right: "init adopts it",
    };
  return null;
};
