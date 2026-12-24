/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
LinkedList.live = (() => {
  // The list as it stands at the end of the run on screen.
  const now = (raw, end) =>
    raw.op === "wrong" || end.loop
      ? Live.words(raw.items).map((v, id) => ({ id, v }))
      : end.reach.map((id) => ({ id, v: end.nodes.find((n) => n.id === id).v }));
  const run = (raw, ctx, op, find) => {
    const list = now(raw, ctx.end);
    const at = find(list);
    if (at < 0 || at === undefined) return null;
    if (op === "delete" && list.length < 2) return "Leave at least one node in the list.";
    return {
      ...raw,
      items: list.map((n) => n.v).join(" "),
      op,
      index: String(at),
      item: op === "insert" ? ctx.x : "",
    };
  };
  return {
    box: { label: "Number", value: "9", next: () => String(Live.int(1, 99)) },
    buttons: [
      { t: "Add at the front", do: (raw, ctx) => run(raw, ctx, "insert", () => 0) },
      { t: "Add at the end", do: (raw, ctx) => run(raw, ctx, "insert", (l) => l.length) },
    ],
    hits: [
      {
        on: /^n(\d+)$/,
        says: "Delete",
        do: (raw, ctx) => run(raw, ctx, "delete", (l) => l.findIndex((n) => n.id === +ctx.m[1])),
      },
      {
        on: /^e(\d+)$/,
        says: "Insert after this link",
        do: (raw, ctx) => run(raw, ctx, "insert", (l) => l.findIndex((n) => n.id === +ctx.m[1]) + 1),
      },
    ],
    tip: "Click a node to delete it. Click an arrow to insert the number there.",
  };
})();
