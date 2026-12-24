/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
AvlTree.guess = (s, n) => {
  if (n.phase === "walk" || n.phase === "unbalanced") {
    const key = n.phase === "walk" ? n.marks.active[0] : n.marks.error[0];
    return {
      ask: `Go back up to ${key}. Is it still balanced?`,
      options: ["Yes", "No"],
      right: n.phase === "walk" ? "Yes" : "No",
    };
  }
  if (s.phase === "unbalanced") {
    const [side, inner] = s.marks.kind.split("-");
    const [child] = s.marks.done;
    const [top] = s.marks.error;
    const away = side === "left" ? "right" : "left";
    const one = `Rotate ${top} ${away}`;
    const two = `First ${child} ${side}, then ${top} ${away}`;
    return {
      ask: `The path goes ${side}, then ${inner}. What fixes it?`,
      options: [one, two],
      right: side === inner ? one : two,
    };
  }
  return null;
};
AvlTree.random = () => {
  const [last, ...start] = Live.distinct(7, 1, 99);
  return { start: start.join(" "), insert: String(last) };
};
