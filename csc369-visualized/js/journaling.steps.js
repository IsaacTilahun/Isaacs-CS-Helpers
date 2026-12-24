/* Appending a block to a file, with a crash at any point, with or without a journal. */
const Journaling = (VISUALIZATIONS.Journaling = (() => {
  const PLACES = ["inode", "bitmap", "data"];
  const DOES = {
    inode: "The file now points at block 7",
    bitmap: "Block 7 is marked as used",
    data: "Block 7 holds the new text",
  };
  const verdict = (d) => {
    const n = PLACES.filter((p) => d[p]).length;
    if (n === 0) return { ok: true, text: "The append never happened, and everything agrees. Safe." };
    if (n === 3) return { ok: true, text: "The append happened completely. Safe." };
    if (d.inode && !d.bitmap)
      return {
        ok: false,
        text: "The file uses block 7, but the bitmap says it is free. Another file could overwrite it.",
      };
    if (d.inode)
      return { ok: false, text: "Everything looks fine, but the file ends in whatever junk was in block 7." };
    if (!d.bitmap)
      return {
        ok: true,
        text: "The text is on disk but nothing points at it, so it is as if the append never happened. Safe.",
      };
    return { ok: false, text: "Block 7 is marked as used, but no file uses it. The space is lost." };
  };
  return {
    colours: { active: "Being written now", done: "Written, or consistent", error: "Crashed, or broken" },
    verdict,
    fields: [
      {
        name: "mode",
        label: "File system",
        type: "select",
        options: [
          ["plain", "No journal"],
          ["journal", "With a journal"],
        ],
      },
      {
        name: "crash",
        label: "Crash after this many writes",
        type: "text",
        numeric: true,
        hint: "0 to 8. Use 8 for no crash.",
      },
    ],
    presets: [
      { label: "No journal, crash", raw: { mode: "plain", crash: "1" } },
      { label: "No journal, later crash", raw: { mode: "plain", crash: "2" } },
      { label: "Journal, crash early", raw: { mode: "journal", crash: "3" } },
      { label: "Journal, crash late", raw: { mode: "journal", crash: "6" } },
      { label: "Journal, no crash", raw: { mode: "journal", crash: "8" } },
    ],
    parseInput(raw) {
      const c = Parse.whole(raw.crash, { name: "Writes", lo: 0, hi: 8 });
      return c.error
        ? { ok: false, error: c.error }
        : { ok: true, input: { journal: raw.mode === "journal", crash: c.value } };
    },
    generateSteps({ journal, crash }) {
      const log = { begin: false, inode: false, bitmap: false, data: false, commit: false };
      const disk = { inode: false, bitmap: false, data: false };
      let hot = null;
      let down = false; // the power is off
      let crashed = false; // it has been off at some point
      let writes = 0;
      const { steps, say } = Track(() => ({ journal, log, disk, hot, down, crashed }));
      say(
        "Adding a block to a file takes three writes: the inode, the bitmap and the data. The file already uses blocks a and b, and block 7 is free."
      );
      const todo = [
        ...(journal
          ? Object.keys(log).map((k) => [
              log,
              k,
              {
                begin: "First write a note in the journal: a change is starting.",
                commit: "Write the commit mark. From here on, the change will happen no matter what.",
              }[k] || `Write the new ${k} into the journal, not to its real place yet.`,
            ])
          : []),
        ...PLACES.map((k) => [
          disk,
          k,
          journal ? `Copy the ${k} to its real place.` : `Write the ${k}. ${DOES[k]}.`,
        ]),
      ];
      const write = ([where, k, text]) => {
        where[k] = true;
        hot = [where === log ? "log" : "disk", k];
        say(text);
      };
      for (const step of todo) {
        if (writes++ >= crash) {
          down = crashed = true;
          break;
        }
        write(step);
      }
      hot = null;
      if (crashed) {
        say("The power goes out. Only what reached the disk is still there.");
        down = false;
        if (journal) {
          if (log.commit) {
            say(
              "On restart, the journal has a commit mark. Do the whole change again. Repeating a write is harmless."
            );
            for (const k of PLACES) write([disk, k, `Copy the ${k} from the journal to its real place.`]);
          } else {
            say("On restart, there is no commit mark. The note is incomplete, so throw it away.");
          }
        }
      }
      if (journal && (log.commit || crashed)) for (const k in log) log[k] = false;
      hot = null;
      const v = verdict(disk);
      say(v.text, { ok: v.ok, end: true });
      return steps;
    },
  };
})());
