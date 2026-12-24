/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Inodes.live = {
  tip: "Open a file and count how many disk reads it takes.",
  picks: ["path"],
  slides: [
    { field: "block", label: "Block", min: 0, max: 5, then: "start", when: (raw) => /cat/.test(raw.path) },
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
