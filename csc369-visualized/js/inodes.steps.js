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
  const DIRECT = 4; // pointers in the inode itself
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
  /** The same disk with one more file in /home, of the given number of blocks. */
  const diskWith = ({ name, size }) => {
    const numbers = Array.from({ length: size }, (_, i) => 20 + i);
    const indirect = size > DIRECT ? 19 : undefined;
    const data = Object.fromEntries(numbers.map((n, i) => [n, { data: `${name}, part ${i}` }]));
    return {
      inodes: { ...INODES, 7: ["file", numbers.slice(0, DIRECT), indirect] },
      blocks: {
        ...BLOCKS,
        ...data,
        9: { names: { ...BLOCKS[9].names, [name]: 7 } },
        ...(indirect && { [indirect]: { pointers: numbers.slice(DIRECT) } }),
      },
    };
  };
  const OWN = { name: "notes.txt", size: "7" };
  return {
    colours: { active: "Being read now", done: "Already read", error: "Not found" },
    fields: [
      {
        name: "path",
        label: "Path",
        type: "select",
        options: [
          ...["/home/todo.txt", "/home/copy.txt", "/pics/cat.jpg", "/pics/dog.jpg"].map((p) => [p, p]),
          ["own", "Your own file"],
        ],
      },
      {
        name: "name",
        label: "Name of your file",
        type: "text",
        hint: "Letters, digits, dots and dashes.",
        when: ["path", "own"],
      },
      {
        name: "size",
        label: "Blocks in your file",
        type: "text",
        numeric: true,
        hint: "1 to 12.",
        when: ["path", "own"],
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
      { label: "A small file", raw: { path: "/home/todo.txt", block: "0", ...OWN } },
      { label: "A larger file", raw: { path: "/pics/cat.jpg", block: "5", ...OWN } },
      { label: "Two names, one file", raw: { path: "/home/copy.txt", block: "0", ...OWN } },
      { label: "Your own file", raw: { path: "own", block: "6", ...OWN } },
      { label: "No such file", raw: { path: "/pics/dog.jpg", block: "0", ...OWN } },
    ],
    parseInput(raw) {
      const b = Parse.whole(raw.block, { name: "Block", lo: 0, hi: 11 });
      if (b.error) return { ok: false, error: b.error };
      const isOwn = raw.path === "own";
      const own = { name: String(raw.name ?? OWN.name).trim(), size: 1 };
      if (isOwn) {
        if (!/^[\w.-]{1,16}$/.test(own.name) || /^\.+$/.test(own.name) || BLOCKS[9].names[own.name])
          return {
            ok: false,
            error: "Give your file a new name of up to 16 letters, digits, dots or dashes.",
          };
        const size = Parse.whole(raw.size, { name: "The size", lo: 1, hi: 12 });
        if (size.error) return { ok: false, error: size.error };
        own.size = size.value;
      }
      const path = isOwn ? `/home/${own.name}` : raw.path;
      return { ok: true, input: { path, block: b.value, own: isOwn ? own : null } };
    },
    generateSteps({ path, block, own }) {
      const { inodes, blocks } = own ? diskWith(own) : { inodes: INODES, blocks: BLOCKS };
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
        inode: open && inodes[open],
        blk,
        content: blk && blocks[blk],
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
        const from = inodes[ino][1][0];
        data(
          from,
          `Read block ${from}. A directory is just a list of names and inode numbers. Look for "${name}".`
        );
        const next = blocks[from].names[name];
        if (!next) {
          failed = true;
          say(
            `"${name}" is not in the list, so opening the file fails. That took ${reads.length} disk reads.`
          );
          return steps;
        }
        pick = name;
        const twin = Object.keys(blocks[from].names).find(
          (n) => n !== name && blocks[from].names[n] === next
        );
        say(
          twin && !twin.startsWith(".") && !name.startsWith(".")
            ? `"${name}" is inode ${next}, the same inode as "${twin}". Two names, one file. This is a hard link.`
            : `"${name}" is inode ${next}.`
        );
        ino = next;
        const last = i === parts.length - 1;
        inode(
          next,
          `Read inode ${next}. It is a ${inodes[next][0]}${
            last ? ", and it lists where the data is. The name is not in here" : ""
          }.`
        );
      }
      at = parts.length;
      const [, direct, indirect] = inodes[ino];
      let target = direct[block];
      if (block < DIRECT && target !== undefined) {
        pick = block;
        say(`Block ${block} of the file is direct pointer ${block}: disk block ${target}.`);
      } else if (block >= DIRECT && indirect) {
        pick = "indirect";
        say(
          `Block ${block} is past the ${DIRECT} direct pointers, so follow the indirect one to block ${indirect}.`
        );
        data(indirect, `Read block ${indirect}. It holds more pointers and no data.`);
        target = blocks[indirect].pointers[block - DIRECT];
        pick = block - DIRECT;
        if (target) say(`Entry ${block - DIRECT} here is block ${block} of the file: disk block ${target}.`);
      }
      if (target === undefined) {
        failed = true;
        say(`The file has no block ${block}. It ends before that.`);
        return steps;
      }
      data(target, `Read block ${target}. This is the data: "${blocks[target].data}".`);
      phase = "end";
      say(
        `One block of data cost ${reads.length} disk reads. This is why systems keep recent inodes and directories in memory.`
      );
      return steps;
    },
  };
})());
