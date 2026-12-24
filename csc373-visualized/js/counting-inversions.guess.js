/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
CountingInversions.guess = (s, n) => {
  if (n.pick === null || n.pick === s.pick || !s.L.length || !s.R.length) return null;
  const [l] = s.L;
  const [r] = s.R;
  const took = n.out.at(-1);
  if (took.id === l.id)
    return {
      ask: `${l.v} and ${r.v} are first in line. Which goes next?`,
      options: [l.v, r.v],
      right: l.v,
      why: "The smaller one goes first.",
    };
  const crossed = s.L.length;
  return {
    ask: `${r.v} goes first, ahead of ${s.L.map((item) => item.v).join(
      ", "
    )}. How many pairs does that count?`,
    options: Live.choices(crossed, [0, 1, 2, 3, crossed + 1]),
    right: crossed,
  };
};
CountingInversions.random = () => ({ list: Live.distinct(Live.int(4, 6), 1, 20).join(" ") });
