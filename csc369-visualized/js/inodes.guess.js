/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Inodes.guess = (s, n) => {
  if (n.phase === "inode" && s.phase === "block" && s.content?.names) {
    const name = s.parts[s.at];
    const right = s.content.names[name];
    if (right === undefined) return null;
    const pool = [...Object.values(s.content.names), s.ino, s.blk];
    return {
      ask: `The directory says which inode "${name}" is. Which inode is read next?`,
      options: Live.choices(right, pool),
      right,
    };
  }
  if (n.phase === "inode" && s.phase === "start")
    return {
      ask: "Where does every path start?",
      options: ["The root directory", "The file itself", "The bitmap"],
      right: "The root directory",
    };
  if (n.phase === "end" && s.phase !== "end") {
    const right = n.reads.length;
    return {
      ask: "How many disk reads did that one block take?",
      options: Live.choices(right, [1, right - 1, right + 1, right * 2]),
      right,
    };
  }
  return null;
};
Inodes.random = () => ({
  ...Inodes.presets[0].raw,
  path: Live.one(["/home/todo.txt", "/pics/cat.jpg", "/home/copy.txt"]),
  block: "0",
});
