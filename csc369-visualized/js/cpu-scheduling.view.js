/* Gantt chart with one row per job, the ready queue, and the timing table. */
CpuScheduling.view = (s) => {
  const horizon = s.horizon;
  const U = Math.max(horizon > 60 ? 10 : 15, Math.min(30, 660 / horizon));
  const X = 40;
  const R = 38;
  const W = X + horizon * U + 16;
  const H = s.jobs.length * R + 40;
  const every = U < 22 ? 5 : 2;

  let g = "";
  for (let t = 0; t <= horizon; t++) {
    const major = t % every === 0;
    g += `<line x1="${X + t * U}" y1="6" x2="${X + t * U}" y2="${
      H - 28
    }" stroke="var(--line)" stroke-width="${major ? 1 : 0.4}"/>`;
    if (major) g += Draw.text({ x: X + t * U, y: H - 14, t, anchor: "middle", cls: "dim mono" });
  }
  s.jobs.forEach((j, row) => {
    const y = 8 + row * R;
    g += Draw.text({
      x: 12,
      y: y + R / 2 - 2,
      t: j.name,
      cls: "big mono",
      tone: s.running === j.name ? "active" : "",
    });
    // Outline from arrival to finish: the whole of it is turnaround time.
    const until = j.finish ?? s.time;
    if (until > j.arrival)
      g += `<line data-k="wait-${Draw.esc(j.name)}" x1="${X + j.arrival * U}" y1="${y + R / 2 - 2}" x2="${
        X + until * U
      }" y2="${y + R / 2 - 2}" stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="2 4"/>`;
    g += `<path d="M${X + j.arrival * U} ${y + 4}v24" stroke="var(--ink)" stroke-width="3"/>`;
  });
  s.gantt.forEach((b, i) => {
    if (!b.job) return;
    const row = s.jobs.findIndex((j) => j.name === b.job);
    const w = (b.end - b.start) * U;
    g += Draw.cell({
      k: "g" + i,
      x: X + b.start * U,
      y: 8 + row * R + 3,
      w,
      h: R - 10,
      t: w >= 26 ? b.end - b.start : "",
      tone: i === s.gantt.length - 1 && s.phase !== "end" && s.phase !== "pick" ? "active" : "done",
      cls: "small",
    });
  });
  if (s.phase !== "end")
    g += `<g data-k="now" style="transform:translate(${X + s.time * U}px,0px)"><path d="M0 2V${
      H - 26
    }" stroke="var(--active-line)" stroke-width="3"/></g>`;

  const queue = (q) =>
    Draw.chips(
      q.map((name) => ({ k: name, t: `${name} (${s.jobs.find((j) => j.name === name).remaining} left)` })),
      "empty"
    );
  const queues =
    s.policy === "mlfq"
      ? s.queues
          .map((q, i) =>
            Draw.panel(`Level ${i + 1}`, queue(q), { note: `allotment ${s.quantum * 2 ** i}`, k: "q" + i })
          )
          .join("")
      : Draw.panel(s.policy === "sjf" ? "Ready jobs" : "Ready queue", queue(s.queues[0]), {
          note: s.policy === "sjf" ? "" : "front first",
          k: "q0",
        });

  const rows = s.jobs.map((j) => ({
    k: j.name,
    tone: s.running === j.name ? "active" : "",
    cells: [
      j.name,
      j.arrival,
      j.burst,
      { t: j.finish === null ? "" : j.finish - j.arrival, tone: j.finish !== null ? "done" : "" },
      { t: j.first === null ? "" : j.first - j.arrival, tone: j.first !== null ? "done" : "" },
    ],
  }));
  const f = (v) => v.toFixed(2);

  return (
    Draw.panel("", Draw.svg(W, H, g, { label: `Gantt chart up to time ${s.time}` }), {
      w: W,
      k: "timeline",
    }) +
    `<div class="row" data-k="queues">` +
    Draw.panel("On the CPU", Draw.chips(s.running ? [{ t: s.running, tone: "active" }] : [], "no one"), {
      k: "cpu",
    }) +
    queues +
    `</div>` +
    Draw.panel("Jobs", Draw.table({ cols: ["Job", "Arrives", "Runs for", "Turnaround", "Response"], rows }), {
      k: "jobs",
    }) +
    (s.compare
      ? Draw.panel(
          "Average on these jobs",
          Draw.table({
            cols: ["Policy", "Turnaround", "Response"],
            rows: s.compare.map((c) => ({
              k: c.policy,
              tone: c.policy === s.policy ? "done" : "",
              cells: [CpuScheduling.POLICIES[c.policy], f(c.turnaround), f(c.response)],
            })),
          }),
          { k: "compare" }
        )
      : "")
  );
};
