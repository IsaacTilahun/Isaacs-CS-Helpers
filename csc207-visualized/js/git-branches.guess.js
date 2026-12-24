/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
GitBranches.guess = (s, n) => {
  const names = Object.keys(s.branches);
  if (n.commits.length > s.commits.length && !s.base && names.length > 1)
    return { ask: "Now you commit. Which name moves forward?", options: names.slice(0, 5), right: s.head };
  const isMerge = n.cmd?.startsWith("git merge") && n.cmd !== s.cmd;
  const options = ["Only the name moves", "A new commit with two parents", "A conflict"];
  if (
    isMerge &&
    !n.base &&
    n.commits.length === s.commits.length &&
    n.branches[n.head] !== s.branches[s.head]
  )
    return { ask: `Now you run ${n.cmd}. What happens?`, options, right: options[0] };
  if (s.base && !s.clash)
    return { ask: "What does the merge do now?", options, right: n.clash ? options[2] : options[1] };
  return null;
};
GitBranches.random = () => {
  const files = ["app", "form", "readme"];
  const commit = () => `commit ${Live.one(files)}`;
  return {
    commands: [
      "commit app",
      "branch login",
      "checkout login",
      commit(),
      "checkout main",
      ...(Live.int(0, 2) ? [commit()] : []),
      "merge login",
    ].join("\n"),
  };
};
