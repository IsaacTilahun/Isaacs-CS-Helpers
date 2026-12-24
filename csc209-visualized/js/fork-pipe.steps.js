/* fork, descriptor tables and the kernel's rules for pipes. No DOM. */
const ForkPipe = (VISUALIZATIONS.ForkPipe = (() => {
  const CHUNK = 4;

  const parseInput = (raw) => {
    if (raw.program === "forks") {
      const forks = Number(raw.forks);
      if (![1, 2, 3].includes(forks))
        return { ok: false, error: "Pick 1, 2 or 3 calls to fork. Four would already make 16 processes." };
      return { ok: true, input: { program: "forks", forks } };
    }
    if (raw.program !== "pipe") return { ok: false, error: "Pick a program." };
    const message = String(raw.message ?? "");
    if (!/^[\x21-\x7e]*$/.test(message))
      return { ok: false, error: "Use letters, digits and symbols in the message, with no spaces." };
    if (message.length > 80) return { ok: false, error: Parse.over(message.length, 80, "characters") };
    return {
      ok: true,
      input: {
        program: "pipe",
        message,
        childCloses: raw.childCloses === "yes",
        parentCloses: raw.parentCloses === "yes",
      },
    };
  };

  const pipeCode = ({ childCloses, parentCloses }) => [
    "int fd[2];",
    "pipe(fd);",
    "if (fork() == 0) {",
    childCloses ? "  close(fd[1]);" : "  // forgot close(fd[1]);",
    "  while (read(fd[0], buf, 4) > 0)",
    "    use(buf);",
    "  exit(0);",
    "}",
    "close(fd[0]);",
    "write(fd[1], msg, strlen(msg));",
    parentCloses ? "close(fd[1]);" : "// forgot close(fd[1]);",
    "wait(NULL);",
  ];

  const pipeSteps = ({ message, childCloses, parentCloses }) => {
    const steps = [];
    const terminal = { 0: "terminal", 1: "terminal", 2: "terminal" };
    const parent = { pid: 100, name: "Parent", status: "running", fds: { ...terminal }, got: null };
    let child = null;
    let buffer = null;
    let got = "";
    const alive = () => [parent, child].filter((p) => p && p.status !== "exited");
    const holding = (end) => alive().filter((p) => Object.values(p.fds).includes(end)).length;
    const push = (codeLine, caption, { active = null, fd = [], stuck = false } = {}) =>
      steps.push({
        caption,
        codeLine,
        state: JSON.parse(
          JSON.stringify({
            program: "pipe",
            parent,
            child,
            buffer,
            got,
            active,
            fd,
            stuck,
            readers: holding("read end"),
            writers: holding("write end"),
          })
        ),
      });

    push(
      1,
      "One process is running. Descriptors 0, 1 and 2 are its input, output and error, all connected to the terminal.",
      { active: 100 }
    );
    parent.fds[3] = "read end";
    parent.fds[4] = "write end";
    buffer = "";
    push(
      2,
      "pipe makes a buffer in the kernel and fills in fd: fd[0] is 3, the read end, and fd[1] is 4, the write end.",
      { active: 100, fd: [3, 4] }
    );
    child = { pid: 101, name: "Child", status: "running", fds: { ...parent.fds } };
    push(
      3,
      "fork copies the process, open descriptors included. It returns 0 in the child, which goes into the if. The parent gets the child's pid and skips to line 9.",
      { active: 101, fd: [3, 4] }
    );
    if (childCloses) {
      delete child.fds[4];
      push(
        4,
        "The child only reads, so it closes its copy of the write end. The parent's copy is not affected.",
        { active: 101, fd: [4] }
      );
    } else
      push(
        4,
        "The child only reads, but the line that closes its write end is missing. Remember that descriptor 4 is still open here.",
        { active: 101, fd: [4] }
      );

    /* The rule for read on a pipe. Returns "data", "eof" or "block". */
    const read = () => {
      if (buffer.length) {
        const part = buffer.slice(0, CHUNK);
        buffer = buffer.slice(CHUNK);
        got += part;
        return { kind: "data", part };
      }
      return { kind: holding("write end") ? "block" : "eof" };
    };

    child.status = "blocked in read";
    push(
      5,
      "The child reads first, but the pipe is empty. A write end is open, so data may still come, and read blocks. This wait is normal.",
      { active: 101, fd: [3] }
    );
    delete parent.fds[3];
    push(9, "The parent only writes, so it closes its copy of the read end.", { active: 100, fd: [3] });
    buffer = message;
    if (message) {
      child.status = "running";
      push(
        10,
        `The parent writes "${message}" (${message.length} byte${
          message.length === 1 ? "" : "s"
        }) into the pipe. That wakes the child.`,
        { active: 100, fd: [4] }
      );
    } else
      push(10, "The message is empty, so write puts nothing in the pipe and the child stays blocked.", {
        active: 100,
        fd: [4],
      });
    if (parentCloses) {
      delete parent.fds[4];
      push(
        11,
        `The parent has finished writing and closes its write end. Open write ends left: ${holding(
          "write end"
        )}.`,
        { active: 100, fd: [4] }
      );
    } else
      push(11, "The parent has finished writing, but never closes its write end.", { active: 100, fd: [4] });
    parent.status = "blocked in wait";
    push(12, "The parent calls wait, which blocks until the child exits.", { active: 100 });

    for (;;) {
      const r = read();
      if (r.kind === "data") {
        child.status = "running";
        push(
          5,
          `read returns ${r.part.length}: the child gets "${r.part}". ${
            buffer.length
              ? `${buffer.length} byte${buffer.length === 1 ? " is" : "s are"} still in the pipe.`
              : "The pipe is empty again."
          }`,
          { active: 101, fd: [3] }
        );
        continue;
      }
      if (r.kind === "eof") {
        child.status = "running";
        push(
          5,
          "The pipe is empty and no process has the write end open. Nothing more can ever arrive, so read returns 0: end of file.",
          { active: 101, fd: [3] }
        );
        child.status = "exited";
        child.fds = {};
        push(7, "The loop ends and the child exits. The kernel closes whatever descriptors it still had.", {
          active: 101,
        });
        parent.status = "running";
        push(12, "wait returns in the parent. Both processes finished cleanly.", { active: 100 });
        return steps;
      }
      const holders = alive()
        .filter((p) => Object.values(p.fds).includes("write end"))
        .map((p) => p.name.toLowerCase());
      child.status = "blocked in read";
      push(
        5,
        `The pipe is empty, but the ${holders.join(" and the ")} still ${
          holders.length > 1 ? "have" : "has"
        } a write end open. The kernel assumes more data could come, so read blocks.`,
        { active: 101, fd: [4], stuck: true }
      );
      push(
        undefined,
        `Deadlock. The child waits for the write end to close${
          holders.includes("child") ? ", which includes its own copy" : ""
        }. The parent waits for the child to exit. Neither will ever happen.`,
        { fd: [4], stuck: true }
      );
      return steps;
    }
  };

  const forkSteps = ({ forks }) => {
    const steps = [];
    const procs = [{ pid: 100, parent: null, born: 0 }];
    const printed = [];
    let next = 101;
    const push = (codeLine, caption, active = []) =>
      steps.push({
        caption,
        codeLine,
        state: JSON.parse(JSON.stringify({ program: "forks", forks, procs, printed, active })),
      });
    push(1, "One process starts running main.", [100]);
    for (let i = 1; i <= forks; i++) {
      const callers = procs.slice();
      for (const p of callers) {
        const child = { pid: next++, parent: p.pid, born: i };
        procs.push(child);
        push(
          1 + i,
          `Process ${p.pid} reaches fork number ${i} and creates ${child.pid}. Both continue from the line after it.`,
          [p.pid, child.pid]
        );
      }
    }
    for (const p of procs) {
      printed.push(p.pid);
      push(
        2 + forks,
        `Process ${p.pid} prints its line.${
          printed.length === procs.length
            ? ` That makes ${procs.length} line${procs.length === 1 ? "" : "s"} from one printf in the code.`
            : ""
        }`,
        [p.pid]
      );
    }
    push(
      undefined,
      `${forks} call${
        forks === 1 ? "" : "s"
      } to fork, each made by every process alive at the time, gives 2^${forks} = ${procs.length} processes.`
    );
    return steps;
  };

  const base = { program: "pipe", childCloses: "yes", parentCloses: "yes", message: "hello!", forks: "2" };
  const yesNo = [
    ["yes", "Yes"],
    ["no", "No, it is forgotten"],
  ];
  return {
    colours: {
      active: "Running this step",
      done: "Finished",
      error: "Open write end that blocks the reader",
    },
    codeTitle: "Program",
    pseudocode: (input) =>
      input.program === "pipe"
        ? pipeCode(input)
        : ["int main(void) {", ...Array(input.forks).fill("  fork();"), '  printf("hello\\n");', "}"],
    fields: [
      {
        name: "program",
        label: "Program",
        type: "select",
        options: [
          ["pipe", "Parent writes, child reads"],
          ["forks", "Several forks in a row"],
        ],
      },
      {
        name: "childCloses",
        label: "Child closes its write end?",
        type: "select",
        options: yesNo,
        when: ["program", "pipe"],
      },
      {
        name: "parentCloses",
        label: "Parent closes its write end?",
        type: "select",
        options: yesNo,
        when: ["program", "pipe"],
      },
      {
        name: "message",
        label: "Message",
        type: "text",
        hint: "No spaces. May be empty.",
        when: ["program", "pipe"],
      },
      {
        name: "forks",
        label: "Calls to fork",
        type: "select",
        options: [
          ["1", "1"],
          ["2", "2"],
          ["3", "3"],
        ],
        when: ["program", "forks"],
      },
    ],
    presets: [
      { label: "One fork", raw: { ...base, program: "forks", forks: "1" } },
      { label: "Two forks", raw: { ...base, program: "forks", forks: "2" } },
      { label: "Pipe, everything closed", raw: base },
      { label: "Child forgets to close", raw: { ...base, childCloses: "no" } },
      { label: "Parent forgets to close", raw: { ...base, parentCloses: "no" } },
      { label: "Three forks", raw: { ...base, program: "forks", forks: "3" } },
    ],
    parseInput,
    generateSteps: (input) => (input.program === "pipe" ? pipeSteps(input) : forkSteps(input)),
  };
})());
