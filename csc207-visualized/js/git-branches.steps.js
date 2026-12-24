/* A small git: commits, branches, HEAD and three kinds of merge. */
const GitBranches = (VISUALIZATIONS.GitBranches = (() => ({
  colours: {
    active: "What this command touched",
    done: "The commit where two branches split",
    error: "Conflict",
  },
  fields: [
    {
      name: "commands",
      label: "Commands",
      type: "lines",
      rows: 8,
      hint: "commit <file>, branch <name>, checkout <name> or merge <name>.",
    },
  ],
  presets: [
    {
      label: "Two branches",
      raw: {
        commands:
          "commit app\nbranch login\ncheckout login\ncommit form\ncommit form\ncheckout main\ncommit readme\nmerge login",
      },
    },
    {
      label: "Fast-forward",
      raw: {
        commands:
          "commit app\nbranch login\ncheckout login\ncommit form\ncommit form\ncheckout main\nmerge login",
      },
    },
    {
      label: "Conflict",
      raw: {
        commands:
          "commit app\nbranch login\ncheckout login\ncommit app\ncheckout main\ncommit app\nmerge login",
      },
    },
  ],
  parseInput(raw) {
    const lines = String(raw.commands ?? "")
      .split("\n")
      .map((l) => l.trim().replace(/^git\s+/, ""))
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one command, such as commit app." };
    if (lines.length > 100) return { ok: false, error: Parse.over(lines.length, 100, "commands") };
    const branches = ["main"];
    const cmds = [];
    let head = "main";
    for (const l of lines) {
      const m = l.match(/^(commit|branch|checkout|merge)\s+([\w.-]{1,12})$/);
      if (!m)
        return {
          ok: false,
          error: `Cannot read "${l.slice(
            0,
            24
          )}". Try commit app, branch login, checkout login or merge login.`,
        };
      const [, op, arg] = m;
      if (op === "branch" && branches.includes(arg))
        return { ok: false, error: `There is already a branch called ${arg}.` };
      if ((op === "checkout" || op === "merge") && !branches.includes(arg))
        return { ok: false, error: `There is no branch called ${arg} yet.` };
      if (op === "merge" && arg === head)
        return { ok: false, error: `You are on ${arg}, so it cannot be merged into itself.` };
      if (op === "branch") branches.push(arg);
      if (branches.length > 12) return { ok: false, error: Parse.over(branches.length, 12, "branches") };
      if (op === "checkout") head = arg;
      cmds.push({ op, arg });
    }
    return { ok: true, input: { cmds } };
  },
  generateSteps({ cmds }) {
    const commits = [{ id: "C1", parents: [], lane: 0, files: [] }];
    const branches = { main: "C1" };
    const lanes = ["main"];
    let head = "main";
    let hot = null;
    let moved = null; // the branch name this command changed
    let base = null;
    let cmd = null;
    let clash = null;
    const get = (id) => commits.find((c) => c.id === id);
    const past = (id) => {
      const out = new Set();
      const go = (x) => {
        if (!out.has(x)) {
          out.add(x);
          get(x).parents.forEach(go);
        }
      };
      go(id);
      return out;
    };
    const { steps, say } = Track(() => ({ commits, branches, lanes, head, hot, moved, base, cmd, clash }));
    say(
      "The first commit is C1. The branch main is just a name pointing at it, and HEAD says you are on main."
    );
    const commit = (parents, files) => {
      const c = { id: "C" + (commits.length + 1), parents, lane: lanes.indexOf(head), files };
      commits.push(c);
      branches[head] = c.id;
      moved = head;
      hot = c.id;
      return c;
    };
    for (const { op, arg } of cmds) {
      cmd = `git ${op} ${arg}`;
      base = clash = moved = null;
      if (op === "commit") {
        const c = commit([branches[head]], [arg]);
        cmd = `git commit (changes ${arg})`;
        say(`${c.id} remembers ${c.parents[0]} as its parent, and ${head} moves forward to ${c.id}.`);
      } else if (op === "branch") {
        branches[arg] = branches[head];
        lanes.push(arg);
        moved = arg;
        hot = branches[arg];
        say(
          `A new name, ${arg}, for the commit you are on. Nothing is copied, and you are still on ${head}.`
        );
      } else if (op === "checkout") {
        head = arg;
        moved = arg;
        hot = branches[arg];
        say(`HEAD moves to ${arg}. New commits will now move ${arg}.`);
      } else {
        const ours = branches[head];
        const theirs = branches[arg];
        const a = past(ours);
        const b = past(theirs);
        if (a.has(theirs)) {
          hot = ours;
          say(`${head} already contains everything in ${arg}. Already up to date.`);
          continue;
        }
        if (b.has(ours)) {
          branches[head] = theirs;
          moved = head;
          hot = theirs;
          say(
            `${head} has nothing that ${arg} is missing, so git only moves the name ${head} forward to ${theirs}. No new commit.`
          );
          continue;
        }
        const shared = commits.filter((c) => a.has(c.id) && b.has(c.id));
        base = shared.filter((c) => !shared.some((d) => d !== c && past(d.id).has(c.id))).at(-1).id;
        hot = null;
        const since = past(base);
        const files = (s) =>
          new Set(commits.filter((c) => s.has(c.id) && !since.has(c.id)).flatMap((c) => c.files));
        const fa = files(a);
        const fb = files(b);
        const both = [...fa].filter((f) => fb.has(f));
        say(
          `The two branches split at ${base}. Since then ${head} changed ${Draw.some(
            [...fa],
            4
          )}, and ${arg} changed ${Draw.some([...fb], 4)}.`
        );
        if (both.length) {
          clash = both;
          say(
            `Both changed ${Draw.some(
              both,
              4,
              " and "
            )}. Git cannot tell which version you want, so it stops: a conflict. You edit the file and commit.`
          );
        }
        const c = commit([ours, theirs], [...new Set([...fa, ...fb])]);
        clash = null;
        say(
          `${c.id} is a merge commit. It has two parents, ${ours} and ${theirs}, so the work of both branches is in it.`
        );
      }
    }
    hot = base = cmd = moved = null;
    say(
      `Done. There are ${commits.length} commits, and ${Object.keys(branches).length} names pointing at them.`
    );
    // The most names on one commit, and the longest name, set the spacing for the whole run.
    const pile = Math.max(
      ...steps.map(({ state: { branches: b } }) =>
        Math.max(...Object.values(b).map((id) => Object.values(b).filter((x) => x === id).length))
      )
    );
    for (const s of steps) Object.assign(s.state, { pile, long: Math.max(...lanes.map((n) => n.length)) });
    return steps;
  },
}))());
