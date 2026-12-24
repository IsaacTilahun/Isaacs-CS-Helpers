/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Inodes.live = {
  tip: "Open a file and count the disk reads. Then make your own file, and find out when it gets one read more expensive.",
  picks: ["path"],
  types: [{ field: "name", size: 8, then: "start" }],
  slides: [
    { field: "size", label: "Blocks in the file", min: 1, max: 12, then: "start" },
    {
      field: "block",
      label: "Read block",
      min: 0,
      max: 11,
      then: "start",
      when: (raw) => /cat|own/.test(raw.path),
    },
  ],
  hits: [
    {
      on: /^((?:todo|copy)\.txt|(?:cat|dog)\.jpg)$/,
      says: "Open this file",
      then: "start",
      do: (raw, { m }) => ({ ...raw, path: (/txt/.test(m[1]) ? "/home/" : "/pics/") + m[1], block: "0" }),
    },
  ],
};
