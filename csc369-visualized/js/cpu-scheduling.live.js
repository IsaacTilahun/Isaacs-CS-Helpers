/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
CpuScheduling.live = {
  picks: ["policy"],
  slides: [
    {
      field: "quantum",
      label: "Quantum",
      min: 1,
      max: 6,
      then: "start",
      when: (raw) => /rr|mlfq/.test(raw.policy),
    },
  ],
  box: { label: "Job of length", value: "3", size: 3, next: () => String(Live.int(1, 6)) },
  buttons: [
    {
      t: "Arrives now",
      then: "on",
      do: (raw, { s, x }) => {
        const names = s.jobs.map((j) => j.name);
        const name = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((n) => !names.includes(n));
        return !name
          ? "All 26 letters are in use. Click a job in the table to remove it."
          : { ...raw, jobs: `${raw.jobs}\n${name} ${Math.min(200, s.time || 0)} ${x}` };
      },
    },
  ],
  hits: [
    {
      on: /^([A-Z]\w?)$/,
      only: "tr",
      says: "Remove this job",
      then: "start",
      do: (raw, { m }) =>
        Live.rows(raw.jobs).length < 2
          ? "Leave at least one job."
          : {
              ...raw,
              jobs: Live.rows(raw.jobs)
                .filter((l) => l.split(/[\s,]+/)[0] !== m[1])
                .join("\n"),
            },
    },
  ],
  tip: "Pause at any time and send in a new job. Click a job in the table to remove it.",
};
