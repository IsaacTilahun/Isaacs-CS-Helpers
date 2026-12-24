/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Bcnf.guess = (s, n, { next }) => {
  if (!s.closure) return null;
  const { of, set } = s.closure;
  const has = (columns) => [...columns].every((column) => set.includes(column));
  if (n.phase === "closure" && n.fd !== null) {
    const helps = n.fds.filter(({ from, to }) => has(from) && !has(to));
    if (n.fds.length < 2 || helps.length !== 1) return null;
    const show = ({ from, to }) => `${from} → ${to}`;
    return {
      ask: `You know ${set}. Which rule tells you something new?`,
      options: n.fds.map(show),
      right: show(helps[0]),
    };
  }
  if (n.phase === "closure" && /^Nothing more/.test(next.caption))
    return {
      ask: `${of} tells you ${set}, out of ${n.attrs}. Is ${of} a superkey?`,
      options: ["Yes", "No"],
      right: set === n.attrs ? "Yes" : "No",
    };
  if (n.relations.length > s.relations.length) {
    const all = s.relations[s.current].attrs;
    const given = [...all].filter((column) => of.includes(column)).join("");
    const rest = [...all].filter((column) => !has(column)).join("");
    const told = [...set].filter((column) => !of.includes(column)).join("");
    const keep = (columns) => [...all].filter((column) => columns.includes(column)).join("");
    const right = `${keep(set)} and ${keep(given + rest)}`;
    return {
      ask: `In ${all}, ${of} tells you ${told} but not ${rest}. How should it be split?`,
      options: Live.choices(right, [`${keep(set)} and ${rest}`, `${told} and ${keep(given + rest)}`]),
      right,
    };
  }
  return null;
};
