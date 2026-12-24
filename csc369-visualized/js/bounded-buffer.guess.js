/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
BoundedBuffer.guess = (s, n) => {
  if (!n.now) return null;
  const { pc } = s.th[n.now];
  const line = n.code[n.now][pc];
  const semaphore = line?.match(/^wait\((\w+)\)/)?.[1];
  if (!semaphore || n.ran !== pc) return null;
  const isAsleep = n.th[n.now].asleep !== null;
  return {
    ask: `The ${n.now === "P" ? "producer" : "consumer"} runs ${line}, and ${semaphore} is ${
      s.sem[semaphore]
    }. What happens?`,
    options: ["It goes on", "It falls asleep"],
    right: isAsleep ? "It falls asleep" : "It goes on",
  };
};
BoundedBuffer.random = () => ({
  order: Array.from({ length: 12 }, () => Live.one("PC".split(""))).join(""),
  size: String(Live.int(1, 2)),
  swap: "no",
});
