/* A server loop built on select, with several clients. */
const Select = (VISUALIZATIONS.Select = (() => {
  const LISTEN = 3;
  const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  return {
    colours: { active: "Ready to read", done: "Being watched", error: "Waiting, but not being watched" },
    codeTitle: "Server loop",
    pseudocode: ({ rebuild }) => [
      "while (1) {",
      rebuild ? "    ready = all;  // fresh copy" : "    // forgot: ready = all;",
      "    select(max + 1, &ready, NULL, NULL, NULL);",
      "    if (FD_ISSET(listen, &ready)) accept(...), add the new fd;",
      "    for each client: if (FD_ISSET(fd, &ready)) read(fd, ...);",
      "}",
    ],
    fields: [
      {
        name: "events",
        label: "What happens, one moment per line",
        type: "lines",
        rows: 5,
        hint: "Such as: Ana joins, or Ana says hi, Bo joins. Also: Ana leaves.",
      },
      {
        name: "rebuild",
        label: "Server",
        type: "select",
        options: [
          ["yes", "Rebuilds the set every time"],
          ["no", "Forgets to rebuild it"],
        ],
      },
    ],
    presets: [
      {
        label: "Two clients",
        raw: {
          events: "Ana joins\nBo joins\nBo says hi",
          rebuild: "yes",
        },
      },
      {
        label: "All at once",
        raw: { events: "Ana joins\nBo joins, Ana says hi\nAna leaves, Bo leaves", rebuild: "yes" },
      },
      { label: "Set not rebuilt", raw: { events: "Ana joins\nAna says hi\nBo joins", rebuild: "no" } },
    ],
    parseInput(raw) {
      const lines = String(raw.events ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) return { ok: false, error: "Enter at least one line, such as: Ana joins" };
      if (lines.length > 200) return { ok: false, error: Parse.over(lines.length, 200, "lines") };
      const here = new Set();
      const moments = [];
      for (const line of lines) {
        const now = [];
        for (const part of line.split(",").map((p) => p.trim())) {
          const m = part.match(/^(\w{1,8}) (joins|leaves|says (\w{1,10}))$/);
          if (!m)
            return {
              ok: false,
              error: `Cannot read "${part.slice(0, 24)}". Try: Ana joins, Ana says hi, or Ana leaves.`,
            };
          const kind = m[3] ? "says" : m[2];
          if ((kind === "joins") === here.has(m[1]))
            return {
              ok: false,
              error: kind === "joins" ? `${m[1]} is already connected.` : `${m[1]} is not connected yet.`,
            };
          if (now.some((e) => e.who === m[1]))
            return { ok: false, error: `${m[1]} appears twice in one line.` };
          now.push({ who: m[1], kind, text: m[3] });
        }
        for (const e of now) e.kind === "joins" ? here.add(e.who) : e.kind === "leaves" && here.delete(e.who);
        if (here.size > 20) return { ok: false, error: Parse.over(here.size, 20, "clients at once") };
        moments.push(now);
      }
      return { ok: true, input: { moments, rebuild: raw.rebuild !== "no" } };
    },
    generateSteps({ moments, rebuild }) {
      const fds = [{ fd: LISTEN, who: "new clients" }];
      let watch = [];
      let ready = [];
      let waiting = [];
      let hot = null;
      let missed = [];
      let phase = "start";
      const { steps, say } = Track(() => ({ fds, watch, ready, waiting, hot, missed, phase }));
      const fdOf = (e) => (e.kind === "joins" ? LISTEN : fds.find((f) => f.who === e.who)?.fd);
      say("One process, many connections. Reading from one of them would block and ignore all the others.");
      let set = [LISTEN];
      let asleep = false; // select has not returned yet
      for (const now of moments) {
        waiting.push(...now);
        hot = null;
        ready = [];
        if (!asleep) {
          if (rebuild) set = fds.map((f) => f.fd);
          watch = set.slice();
          phase = "ask";
          say(
            rebuild
              ? `Rebuild the set with every descriptor: ${and(set)}. Then call select and sleep.`
              : set.length
              ? `Call select with what is left in the set: ${and(set)}.`
              : "The set is empty now, so select watches nobody.",
            { waiting: [] },
            rebuild ? 2 : 3
          );
        }
        ready = [...new Set(waiting.map(fdOf))].filter((fd) => watch.includes(fd)).sort((a, b) => a - b);
        missed = [...new Set(waiting.map(fdOf))].filter((fd) => fd && !watch.includes(fd));
        if (!ready.length) {
          phase = "stuck";
          asleep = true;
          const news = now.map((e) =>
            e.kind === "joins"
              ? `${e.who} tries to connect on descriptor ${LISTEN}`
              : fdOf(e)
              ? `${e.who} is active on descriptor ${fdOf(e)}`
              : `${e.who} is still waiting to be accepted`
          );
          say(
            `${
              now.length > 2 ? `${now.length} clients want something` : news.join(" and ")
            }, but select is not watching ${
              missed.length > 1 ? "those descriptors" : `descriptor ${and(missed)}`
            }. The server sleeps on.`,
            {},
            3
          );
          continue;
        }
        asleep = false;
        set = ready.slice();
        phase = "ready";
        say(`select returns. It cut the set down to the descriptors that are ready: ${and(ready)}.`, {}, 3);
        for (const fd of ready) {
          hot = fd;
          for (const e of waiting.filter((w) => fdOf(w) === fd)) {
            waiting = waiting.filter((w) => w !== e);
            if (e.kind === "joins") {
              let n = LISTEN + 1;
              while (fds.some((f) => f.fd === n)) n++;
              fds.push({ fd: n, who: e.who });
              fds.sort((a, b) => a.fd - b.fd);
              if (!rebuild) set.push(n);
              say(
                `Descriptor ${LISTEN} is ready, so accept will not block. ${e.who} gets descriptor ${n}.`,
                {},
                4
              );
            } else if (e.kind === "says")
              say(`Descriptor ${fd} is ready, so read will not block. ${e.who} said "${e.text}".`, {}, 5);
            else {
              fds.splice(
                fds.findIndex((f) => f.fd === fd),
                1
              );
              set = set.filter((x) => x !== fd);
              say(`Descriptor ${fd} is ready, but read returns 0: ${e.who} left. Close it.`, {}, 5);
            }
          }
        }
      }
      phase = "end";
      hot = null;
      ready = [];
      watch = [];
      say(
        missed.length
          ? "Someone is still waiting to be noticed. The set must be rebuilt before every call."
          : "The server answered everyone without ever getting stuck on one of them."
      );
      const most = Math.max(...steps.map((s) => s.state.fds.length)); // so rows keep their height
      for (const s of steps) s.state.most = most;
      return steps;
    },
  };
})());
