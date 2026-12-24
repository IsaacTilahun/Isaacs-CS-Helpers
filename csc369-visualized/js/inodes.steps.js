/* Reading one block of a file on a tiny disk, counting every disk read. */
const Inodes = (VISUALIZATIONS.Inodes = (() => {
  // inode: [type, block pointers, indirect block]
  const INODES = {
    2: ["directory", [8]],
    3: ["directory", [9]],
    4: ["directory", [10]],
    5: ["file", [11]],
    6: ["file", [12, 13, 14, 15], 16],
  };
  const BLOCKS = {
    8: { names: { home: 3, pics: 4 } },
    9: { names: { "todo.txt": 5, "copy.txt": 5 } },
    10: { names: { "cat.jpg": 6 } },
    11: { data: "buy milk" },
    12: { data: "cat, part 0" },
    13: { data: "cat, part 1" },
    14: { data: "cat, part 2" },
    15: { data: "cat, part 3" },
    16: { pointers: [17, 18] },
    17: { data: "cat, part 4" },
    18: { data: "cat, part 5" },
  };
  return {
    colours: { active: "Being read now", done: "Already read", error: "Not found" },
    INODES,
    BLOCKS,
    fields: [
      {
        name: "path",
        label: "Path",
        type: "select",
        options: ["/home/todo.txt", "/home/copy.txt", "/pics/cat.jpg", "/pics/dog.jpg"].map((p) => [p, p]),
      },
      {
        name: "block",
        label: "Block of the file to read",
        type: "text",
        numeric: true,
        hint: "0 is the first. cat.jpg has six.",
      },
    ],
    presets: [
      { label: "A small file", raw: { path: "/home/todo.txt", block: "0" } },
      { label: "A larger file", raw: { path: "/pics/cat.jpg", block: "5" } },
      { label: "Two names, one file", raw: { path: "/home/copy.txt", block: "0" } },
      { label: "No such file", raw: { path: "/pics/dog.jpg", block: "0" } },
    ],
    parseInput(raw) {
      const b = Parse.whole(raw.block, { name: "Block", lo: 0, hi: 7 });
      return b.error
        ? { ok: false, error: b.error }
        : { ok: true, input: { path: raw.path, block: b.value } };
    },
    generateSteps({ path, block }) {
      const parts = path.split("/").filter(Boolean);
      const reads = [];
      let ino = 2;
      let at = -1;
      let open = null;
      let blk = null;
      let pick = null;
      let phase = "start";
      let failed = false;
      const { steps, say } = Track(() => ({
        parts,
        at,
        reads,
        ino: open,
        inode: open && INODES[open],
        blk,
        content: blk && BLOCKS[blk],
        pick,
        phase,
        failed,
      }));
      const inode = (n, why) => {
        open = n;
        blk = null;
        pick = null;
        phase = "inode";
        reads.push("inode " + n);
        say(why);
      };
      const data = (n, why) => {
        blk = n;
        pick = null;
        phase = "block";
        reads.push("block " + n);
        say(why);
      };
      say(
        `Find ${path} and read block ${block} of it. All we know at the start is that the root directory is inode 2.`
      );
      inode(ino, "Read inode 2, the root directory. It says the directory's contents are in block 8.");
      for (const [i, name] of parts.entries()) {
        at = i;
        const from = INODES[ino][1][0];
        data(
          from,
          `Read block ${from}. A directory is just a list of names and inode numbers. Look for "${name}".`
        );
        const next = BLOCKS[from].names[name];
        if (!next) {
          failed = true;
          say(
            `"${name}" is not in the list, so opening the file fails. That took ${reads.length} disk reads.`
          );
          return steps;
        }
        pick = name;
        say(`"${name}" is inode ${next}.`);
        ino = next;
        const last = i === parts.length - 1;
        inode(
          next,
          `Read inode ${next}. It is a ${INODES[next][0]}${
            last ? ", and it lists where the data is. The name is not in here" : ""
          }.`
        );
      }
      at = parts.length;
      const [, direct, indirect] = INODES[ino];
      let target = direct[block];
      if (block < 4 && target !== undefined) {
        pick = block;
        say(`Block ${block} of the file is direct pointer ${block}: disk block ${target}.`);
      } else if (block >= 4 && indirect) {
        pick = "indirect";
        say(`Block ${block} is past the 4 direct pointers, so follow the indirect one to block ${indirect}.`);
        data(indirect, `Read block ${indirect}. It holds more pointers and no data.`);
        target = BLOCKS[indirect].pointers[block - 4];
        pick = block - 4;
        if (target) say(`Entry ${block - 4} here is block ${block} of the file: disk block ${target}.`);
      }
      if (target === undefined) {
        failed = true;
        say(`The file has no block ${block}. It ends before that.`);
        return steps;
      }
      data(target, `Read block ${target}. This is the data: "${BLOCKS[target].data}".`);
      phase = "end";
      say(
        `One block of data cost ${reads.length} disk reads. This is why systems keep recent inodes and directories in memory.`
      );
      return steps;
    },
  };
})());
