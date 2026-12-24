/* FCFS, SJF, round robin and a three-level feedback queue. No DOM here. */
const CpuScheduling = (VISUALIZATIONS.CpuScheduling = (() => {
  const POLICIES = {
    fcfs: "First come, first served",
    sjf: "Shortest job first",
    rr: "Round robin",
    mlfq: "Feedback queue (MLFQ)",
  };
  const LEVELS = 3;

  const parseInput = (raw) => {
    const lines = String(raw.jobs || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one job, for example: A 0 5" };
    if (lines.length > 26) return { ok: false, error: Parse.over(lines.length, 26, "jobs") };
    const jobs = [];
    for (const l of lines) {
      const m = l.match(/^([A-Za-z]\w?)[\s,]+(\d+)[\s,]+(\d+)$/);
      if (!m)
        return {
          ok: false,
          error: `"${l}" should be a one or two character name, an arrival time and a run time, like: A 0 5`,
        };
      const [name, arrival, burst] = [m[1], +m[2], +m[3]];
      if (jobs.some((j) => j.name === name))
        return { ok: false, error: `Two jobs are called ${name}. Give each one its own name.` };
      if (arrival > 200)
        return { ok: false, error: `${name} arrives at ${arrival}. The latest arrival allowed is 200.` };
      if (burst < 1 || burst > 100)
        return { ok: false, error: `${name} runs for ${burst}. Run times go from 1 to 100.` };
      jobs.push({ name, arrival, burst });
    }
    const total = jobs.reduce((t, j) => t + j.burst, 0);
    if (total > 400) return { ok: false, error: `The run times add up to ${total}. The limit is 400.` };
    const quantum = Number(raw.quantum);
    if (!Number.isInteger(quantum) || quantum < 1 || quantum > 100)
      return { ok: false, error: "The quantum must be a whole number from 1 to 100." };
    if (!POLICIES[raw.policy]) return { ok: false, error: "Pick a policy." };
    return { ok: true, input: { policy: raw.policy, quantum, jobs } };
  };

  const averages = (jobs) => {
    const mean = (f) => jobs.reduce((t, j) => t + f(j), 0) / jobs.length;
    return { turnaround: mean((j) => j.finish - j.arrival), response: mean((j) => j.first - j.arrival) };
  };

  const plural = (k, word) => `${k} ${word}${k === 1 ? "" : "s"}`;

  const simulate = ({ policy, quantum, jobs: input }) => {
    const jobs = input.map((j, order) => ({
      ...j,
      order,
      remaining: j.burst,
      first: null,
      finish: null,
      level: 0,
      used: 0,
    }));
    const queues = Array.from({ length: policy === "mlfq" ? LEVELS : 1 }, () => []);
    const waiting = jobs.slice().sort((a, b) => a.arrival - b.arrival || a.order - b.order);
    const gantt = [];
    const steps = [];
    let time = 0;
    let running = null;

    const allotment = (level) =>
      policy === "rr" ? quantum : policy === "mlfq" ? quantum * 2 ** level : Infinity;
    const push = (phase, codeLine, caption, extra = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          policy,
          quantum,
          phase,
          time,
          running: running && running.name,
          jobs: jobs.map((j) => ({ ...j })),
          queues: queues.map((q) => q.map((j) => j.name)),
          gantt: gantt.slice(),
          averages: null,
          compare: null,
          ...extra,
        },
      });
    const admit = (until) => {
      const names = [];
      while (waiting.length && waiting[0].arrival <= until) {
        const j = waiting.shift();
        queues[0].push(j);
        names.push(j.name);
      }
      return names;
    };
    const choose = () => {
      if (policy === "sjf") {
        const q = queues[0];
        const best = q.reduce((b, j) =>
          j.burst < b.burst ||
          (j.burst === b.burst && (j.arrival < b.arrival || (j.arrival === b.arrival && j.order < b.order)))
            ? j
            : b
        );
        q.splice(q.indexOf(best), 1);
        return best;
      }
      return queues.find((q) => q.length).shift();
    };
    const why = (j) => {
      const others = queues.flat().length;
      if (!others) return `${j.name} is the only job ready, so it runs.`;
      if (policy === "fcfs") return `${j.name} has waited longest, so it runs until it finishes.`;
      if (policy === "sjf")
        return `${j.name} needs ${plural(
          j.burst,
          "unit"
        )}, the least of any ready job, so it runs until it finishes.`;
      if (policy === "rr")
        return `${j.name} is at the front of the queue and gets a turn of up to ${plural(quantum, "unit")}.`;
      return `${j.name} is first in line at level ${
        j.level + 1
      }, and nobody is waiting above. It may use ${plural(allotment(j.level) - j.used, "more unit")}.`;
    };

    push(
      "start",
      undefined,
      `${POLICIES[policy]} with ${plural(jobs.length, "job")}${
        policy === "rr" || policy === "mlfq" ? ` and a quantum of ${quantum}` : ""
      }. Nothing has run yet.`
    );

    while (jobs.some((j) => j.finish === null)) {
      admit(time);
      if (queues.every((q) => !q.length)) {
        const next = waiting[0].arrival;
        const from = time;
        gantt.push({ job: null, start: time, end: next });
        time = next;
        push(
          "idle",
          1,
          `Nothing is ready, so the CPU sits idle from ${from} until ${waiting[0].name} arrives at ${next}.`
        );
        continue;
      }
      const job = choose();
      running = job;
      const start = time;
      // Starved: only jobs that came later, at higher levels, ran since this one stopped.
      const waited = job.stopped === undefined ? 0 : time - job.stopped;
      const starved =
        policy === "mlfq" &&
        waited > 4 &&
        gantt
          .filter((g) => g.start >= job.stopped)
          .every((g) => g.level < job.level && jobs.find((j) => j.name === g.job).arrival > job.arrival);
      push(
        "pick",
        2,
        starved
          ? `At time ${time}, ${job.name} runs again. It waited ${waited} units, because newer jobs kept arriving above it.`
          : `At time ${time}, ${why(job)}`
      );

      if (job.first === null) job.first = start;
      let end = start + Math.min(job.remaining, allotment(job.level) - job.used);
      let preempted = false;
      if (policy === "mlfq" && job.level > 0 && waiting.length && waiting[0].arrival < end) {
        end = waiting[0].arrival;
        preempted = true;
      }
      time = end;
      job.remaining -= end - start;
      job.used += end - start;
      job.stopped = end;
      gantt.push({ job: job.name, start, end, level: job.level });
      const arrived = admit(end);
      const came = arrived.length ? ` ${Draw.and(arrived)} arrived meanwhile.` : "";

      if (job.remaining === 0) {
        job.finish = end;
        running = null;
        push(
          "finish",
          3,
          `${job.name} finishes at ${end}. Turnaround is ${end} \u2212 ${job.arrival} = ${
            end - job.arrival
          }, response is ${job.first} \u2212 ${job.arrival} = ${job.first - job.arrival}.${came}`,
          { last: job.name }
        );
      } else if (preempted) {
        queues[job.level].unshift(job);
        running = null;
        push(
          "preempt",
          5,
          `${Draw.and(arrived)} arrived at the top level at ${end}, so ${
            job.name
          } has to stop. It waits at the front of level ${job.level + 1}.`,
          { last: job.name }
        );
      } else {
        const from = job.level;
        if (policy === "mlfq") job.level = Math.min(LEVELS - 1, job.level + 1);
        job.used = 0;
        queues[policy === "mlfq" ? job.level : 0].push(job);
        running = null;
        push(
          "expire",
          4,
          policy === "mlfq"
            ? job.level > from
              ? `${job.name} used up its time at level ${from + 1}, so it moves down to level ${
                  job.level + 1
                } with ${plural(job.remaining, "unit")} left.${came}`
              : `${
                  job.name
                } used its turn at the bottom level and goes to the back of that line with ${plural(
                  job.remaining,
                  "unit"
                )} left.${came}`
            : `${job.name}'s turn ends at ${end}. It goes to the back of the queue with ${plural(
                job.remaining,
                "unit"
              )} left.${came}`,
          { last: job.name }
        );
      }
    }
    return { steps, jobs, push };
  };

  const generateSteps = (input) => {
    const { steps, jobs, push } = simulate(input);
    const compare = Object.keys(POLICIES).map((policy) => ({
      policy,
      ...averages(simulate({ ...input, policy }).jobs),
    }));
    const mine = averages(jobs);
    const best = (key) => compare.reduce((b, c) => (c[key] < b[key] ? c : b));
    const f = (v) => v.toFixed(2);
    // Everyone waits behind a long first job, and putting short jobs first changes nothing.
    const stuck =
      input.policy === "fcfs" &&
      compare.find((c) => c.policy === "sjf")?.turnaround === mine.turnaround &&
      jobs.slice(1).every((j) => j.burst < jobs[0].burst && j.arrival > jobs[0].arrival);
    push(
      "end",
      undefined,
      `Average turnaround is ${f(mine.turnaround)} and average response is ${f(
        mine.response
      )}. The best of these four policies gets ${f(best("turnaround").turnaround)} and ${f(
        best("response").response
      )}.${stuck ? ` SJF cannot help here: ${jobs[0].name} had already started.` : ""}`,
      { averages: mine, compare }
    );
    // The view needs a fixed time axis from the first step on.
    const horizon = steps[steps.length - 1].state.time;
    for (const st of steps) st.state.horizon = horizon;
    return steps;
  };

  const mixed = "A 0 8\nB 1 4\nC 2 1\nD 5 3";
  return {
    colours: { active: "On the CPU now", done: "Already ran" },
    pseudocode: ({ policy }) => [
      "add jobs that have arrived to the queue",
      {
        fcfs: "run the job at the front",
        sjf: "run the job with the shortest run time",
        rr: "run the front job, up to one quantum",
        mlfq: "run the front job of the top non-empty level",
      }[policy],
      "if it finished: record its finish time",
      ...(policy === "rr"
        ? ["else: move it to the back"]
        : policy === "mlfq"
        ? ["if allotment used: move it down a level", "if a new job arrived above: preempt it"]
        : []),
      "repeat until every job is done",
    ],
    fields: [
      { name: "policy", label: "Policy", type: "select", options: Object.entries(POLICIES) },
      {
        name: "jobs",
        label: "Jobs",
        type: "lines",
        rows: 5,
        hint: "One per line: name, arrival time, run time.",
      },
      {
        name: "quantum",
        label: "Quantum",
        type: "text",
        numeric: true,
        hint: "Used by round robin and the feedback queue.",
      },
    ],
    presets: [
      { label: "FCFS", raw: { policy: "fcfs", jobs: mixed, quantum: "2" } },
      { label: "SJF", raw: { policy: "sjf", jobs: "A 0 8\nB 0 4\nC 0 1\nD 0 3", quantum: "2" } },
      { label: "Round robin", raw: { policy: "rr", jobs: mixed, quantum: "2" } },
      { label: "Feedback queue", raw: { policy: "mlfq", jobs: mixed, quantum: "1" } },
      {
        label: "Stuck behind a long job",
        raw: { policy: "fcfs", jobs: "A 0 12\nB 1 1\nC 2 1\nD 3 1", quantum: "2" },
      },
      {
        label: "Starving a long job",
        raw: { policy: "mlfq", jobs: "A 0 9\nB 3 2\nC 5 2\nD 7 2\nE 9 2\nF 11 2", quantum: "2" },
      },
    ],
    parseInput,
    generateSteps,
    simulate,
    averages,
    POLICIES,
  };
})());
