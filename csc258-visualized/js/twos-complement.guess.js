/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
TwosComplement.guess = (s, n, { next }) => {
  const text = (bits) => bits.map((bit) => bit ?? " ").join("");
  const last = s.rows.at(-1).bits;
  const flipped = last.map((bit) => 1 - bit);
  const plusOne = (bits) =>
    (parseInt(text(bits), 2) + 1).toString(2).padStart(bits.length, "0").slice(-bits.length);
  if (n.rows.length > s.rows.length && /flip every bit/i.test(next.caption)) {
    const right = text(n.rows.at(-1).bits);
    return {
      ask: `Flip every bit of ${text(last)}. What do you get?`,
      options: Live.choices(right, [text(last), plusOne(flipped), plusOne(last)]),
      right,
    };
  }
  if (n.rows.length > s.rows.length && /^(So|Then) add 1/.test(next.caption)) {
    const right = text(n.rows.at(-1).bits);
    return {
      ask: `Now add 1 to ${text(last)}. What do you get?`,
      options: Live.choices(right, [text(last), text(flipped), plusOne(right.split(""))]),
      right,
    };
  }
  if (n.adding.length && n.column !== null && n.column !== s.column) {
    const inputs = n.adding.map((row) => n.rows[row].bits[n.column]);
    const carried = n.column === n.width - 1 ? 0 : s.carry[n.column + 1];
    const total = inputs[0] + inputs[1] + carried;
    return {
      ask: `Next column: ${inputs.join(" + ")}${carried ? " + the carried 1" : ""}. What happens?`,
      options: ["Write 0", "Write 1", "Write 0, carry 1", "Write 1, carry 1"],
      right: `Write ${total % 2}${total > 1 ? ", carry 1" : ""}`,
    };
  }
  return null;
};
TwosComplement.random = () => ({
  problem: `${Live.int(1, 7)} ${Live.one(["+", "-"])} ${Live.int(1, 7)}`,
  bits: "5",
});
