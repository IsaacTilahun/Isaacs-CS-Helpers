/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Select.guess = (s, n) => {
  if (s.phase === "ready" && n.hot !== null && s.hot === null) {
    const isNew = n.hot === 3;
    return {
      ask: `Descriptor ${n.hot} is ready. What should the server call on it?`,
      options: ["accept", "read"],
      right: isNew ? "accept" : "read",
    };
  }
  if (n.phase === "ask" && s.phase !== "start" && n.fds.length > 1)
    return {
      ask: "Before it calls select again, which descriptors must the server put in the set?",
      options: Live.choices(`All ${n.fds.length}`, ["Only the new one", "Only those that were ready"]),
      right: `All ${n.fds.length}`,
    };
  return null;
};
Select.random = () => ({ ...Live.one(Select.presets.slice(0, 2)).raw });
