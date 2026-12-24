/* What you can press, click and drag in this topic. Options: kit/player.js. */
Inodes.live = {
  picks: ["path"],
  slides: [{ field: "block", label: "Block", min: 0, max: 5, then: "start", when: (raw) => /cat/.test(raw.path) }],
  hits: [{ on: /^((?:todo|copy)\.txt|(?:cat|dog)\.jpg)$/, says: "Open this file", then: "start", do: (raw, { m }) => ({ ...raw, path: (/txt/.test(m[1]) ? "/home/" : "/pics/") + m[1], block: "0" }) }],
};
