/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
CpuScheduling.guess = (s, n) => {
  if (n.phase !== "pick" || n.running === s.running) return null;
  const waiting = s.jobs.filter((job) => job.remaining > 0 && job.arrival <= n.time).map((job) => job.name);
  if (waiting.length < 2) return null;
  return {
    ask: `${CpuScheduling.POLICIES[n.policy]}, time ${n.time}: ${waiting.join(", ")} ${
      waiting.length === 2 ? "are both" : "are all"
    } waiting. Who runs next?`,
    options: Live.choices(n.running, waiting),
    right: n.running,
  };
};
CpuScheduling.random = () => ({
  ...CpuScheduling.presets[0].raw,
  policy: Live.one(["fcfs", "sjf", "rr"]),
  jobs: ["A", "B", "C", "D"].map((name, i) => `${name} ${i} ${Live.int(1, 7)}`).join("\n"),
});
