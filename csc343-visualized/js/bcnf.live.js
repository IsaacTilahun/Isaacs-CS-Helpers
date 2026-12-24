/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Bcnf.live = {
  box: { label: "Dependency", value: "B -> E", size: 6 },
  buttons: [
    {
      t: "Add",
      then: "start",
      do: (raw, { x }) =>
        x ? { ...raw, fds: `${raw.fds}\n${x}`.trim() } : "Write a dependency, such as B -> E.",
    },
  ],
  hits: [
    {
      on: /^fd(\d+)$/,
      says: "Remove this dependency",
      then: "start",
      do: (raw, { m }) => ({ ...raw, fds: Live.without(Live.rows(raw.fds), m[1]).join("\n") }),
    },
    {
      on: /^([A-Z])$/,
      says: "Start the closure with or without this letter",
      then: "start",
      do: (raw, { m }) => {
        const s = Live.toggle([...raw.start.toUpperCase()], m[1]);
        return s.length
          ? { ...raw, start: s.sort().join("") }
          : "The closure has to start from at least one letter.";
      },
    },
  ],
  tip: "Click a dependency to remove it. Click a letter to change what the closure starts from.",
};
