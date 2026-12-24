/* Insert, search and delete in an unbalanced binary search tree. No DOM. */
const Bst = (VISUALIZATIONS.Bst = (() => {
  const parseInput = (raw) => {
    const keys = String(raw.start ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    for (const k of keys)
      if (!/^\d+$/.test(k) || +k > 999)
        return { ok: false, error: `"${k.slice(0, 12)}" is not a whole number from 0 to 999.` };
    if (keys.length > 100) return { ok: false, error: Parse.over(keys.length, 100, "starting keys") };
    const lines = String(raw.ops ?? "")
      .split("\n")
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: "Enter at least one operation, for example: delete 30" };
    if (lines.length > 100) return { ok: false, error: Parse.over(lines.length, 100, "operations") };
    const ops = [];
    for (const l of lines) {
      const m = l.match(/^(insert|search|delete)\s+(\d+)$/);
      if (!m)
        return { ok: false, error: `"${l.slice(0, 24)}" should be insert, search or delete, then a number.` };
      if (+m[2] > 999) return { ok: false, error: `${m[2].slice(0, 12)} is too big. Use 0 to 999.` };
      ops.push({ kind: m[1], key: +m[2] });
    }
    return { ok: true, input: { start: keys.map(Number), ops } };
  };

  const clone = (t) => t && { id: t.id, key: t.key, left: clone(t.left), right: clone(t.right) };

  const generateSteps = ({ start, ops }) => {
    const steps = [];
    let root = null;
    let nextId = 0;
    let quiet = true;
    let now = -1;
    let shot = null; // shot: the tree as last copied
    const results = [];
    let skipped = []; // ids this walk never has to look at
    const push = (phase, codeLine, caption, marks = {}) => {
      if (!quiet)
        steps.push({
          caption,
          codeLine,
          state: {
            phase,
            tree: (shot ||= clone(root)),
            ops,
            now,
            results: results.slice(),
            marks: { active: [], done: [], error: [], ...marks },
            skipped,
            kind: ops[Math.max(0, Math.min(now, ops.length - 1))].kind,
          },
        });
    };

    /* Walk down towards key. Returns the node (or null) and how we got there. */
    const descend = (key) => {
      const path = [];
      let at = root;
      let parent = null;
      let side = null;
      while (at) {
        if (key === at.key) return { at, parent, side, path };
        const go = key < at.key ? "left" : "right";
        const other = BinaryTree.inorder(at[go === "left" ? "right" : "left"]).map((nd) => nd.id);
        skipped = skipped.concat(other);
        push(
          "compare",
          1,
          `${key} is ${go === "left" ? "smaller" : "larger"} than ${at.key}, so go ${go}. ${
            other.length
              ? "Everything on the other side can be ignored."
              : "The other side is empty, so nothing is skipped."
          }`,
          { active: [at.id], done: path.slice() }
        );
        path.push(at.id);
        parent = at;
        side = go;
        at = at[go];
      }
      return { at: null, parent, side, path };
    };
    const attach = (parent, side, child) => {
      shot = null;
      if (parent) parent[side] = child;
      else root = child;
    };

    const insert = (key) => {
      const { at, parent, side, path } = descend(key);
      if (at) {
        push("end-op", 2, `${key} is already in the tree, so there is nothing to insert.`, {
          active: [at.id],
          done: path,
        });
        return "already there";
      }
      const nd = { id: nextId++, key, left: null, right: null };
      attach(parent, side, nd);
      push(
        "insert",
        3,
        parent
          ? `There is no ${side} child here, which is exactly where ${key} belongs. Add it as a new leaf.`
          : `The tree is empty, so ${key} becomes the root.`,
        { active: [nd.id], done: path }
      );
      return "inserted";
    };
    const search = (key) => {
      const { at, path } = descend(key);
      if (at)
        push(
          "end-op",
          2,
          `Found ${key} after comparing with ${path.length + 1} key${path.length ? "s" : ""}.`,
          { active: [at.id], done: path }
        );
      else
        push(
          "end-op",
          2,
          `There is nowhere left to go, so ${key} is not in the tree. If it were, it would have to be right here.`,
          { done: path }
        );
      return at ? "found" : "not found";
    };
    const remove = (key) => {
      const { at, parent, side, path } = descend(key);
      if (!at) {
        push("end-op", 2, `${key} is not in the tree, so there is nothing to delete.`, { done: path });
        return "not found";
      }
      const kids = [at.left, at.right].filter(Boolean);
      if (kids.length < 2) {
        push(
          "found",
          kids.length ? 5 : 4,
          kids.length
            ? `Found ${key}. It has one child, ${kids[0].key}, which can take its place.`
            : `Found ${key}. It is a leaf, so nothing depends on it.`,
          { error: [at.id], active: kids.map((c) => c.id), done: path }
        );
        attach(parent, side, kids[0] || null);
        push(
          "removed",
          kids.length ? 5 : 4,
          kids.length
            ? `${
                kids[0].key
              } moves up, along with everything below it. It was already on the correct side of ${
                parent ? parent.key : "everything"
              }.`
            : `Remove the leaf. The rest of the tree is untouched.`,
          { active: kids.map((c) => c.id) }
        );
        return kids.length ? "one child" : "leaf";
      }
      push(
        "found",
        6,
        `Found ${key}. It has two children, so it cannot just be removed. Look for a key that can replace it.`,
        { error: [at.id], done: path }
      );
      let up = at;
      let dir = "left";
      let big = at.left;
      push(
        "replace",
        7,
        `The largest key on the left is bigger than everything else there and smaller than everything on the right. Start at ${big.key}.`,
        { error: [at.id], active: [big.id] }
      );
      while (big.right) {
        up = big;
        dir = "right";
        big = big.right;
        push("replace", 7, `Larger keys are to the right, so keep going right, to ${big.key}.`, {
          error: [at.id],
          active: [big.id],
        });
      }
      const old = at.key;
      at.key = big.key;
      shot = null;
      push(
        "copy",
        8,
        `${big.key} has no right child, so it is the largest. Copy it over ${old}. For a moment it appears twice.`,
        { active: [at.id], error: [big.id] }
      );
      up[dir] = big.left;
      shot = null;
      push(
        "removed",
        9,
        big.left
          ? `Now delete the original ${big.key}. It has one child, ${big.left.key}, which moves up.`
          : `Now delete the original ${big.key}. It is a leaf, so this is easy.`,
        { active: [at.id] }
      );
      return "two children";
    };

    start.forEach(insert);
    quiet = false;
    push(
      "start",
      undefined,
      root
        ? `The tree starts with ${BinaryTree.inorder(root).length} key${
            root.left || root.right ? "s" : ""
          }. Read left to right, they are in order.`
        : "The tree starts out empty."
    );
    ops.forEach((op, i) => {
      now = i;
      skipped = [];
      if (!root && op.kind !== "insert") {
        push("end-op", 2, `The tree is empty, so ${op.key} is not in it.`);
        results.push("not found");
        return;
      }
      results.push({ insert, search, delete: remove }[op.kind](op.key));
    });
    now = ops.length;
    skipped = [];
    const isChain = root && BinaryTree.inorder(root).every((nd) => !nd.left || !nd.right);
    const list = BinaryTree.inorder(root).map((nd) => nd.key);
    push(
      "end",
      undefined,
      list.length
        ? isChain && list.length > 3
          ? `Every node has only one child, so the tree is a chain. Finding the last key means looking at all ${list.length}.`
          : `Done. Reading the tree from left to right still gives the keys in order: ${Draw.some(list)}.`
        : "Done. The tree is empty."
    );
    return steps;
  };

  const tree = "50 25 75 12 37 62 87 30 43 31";
  return {
    colours: {
      active: "Being looked at or moved",
      done: "Path so far",
      error: "To be deleted",
      mute: "Skipped",
    },
    pseudocode: [
      "walk down: smaller left, larger right",
      "search: found, or no node left",
      "insert: add a leaf where the walk ended",
      "delete, no children: remove the node",
      "delete, one child: child takes its place",
      "delete, two children:",
      "  m = largest key on the left",
      "  copy m into the node",
      "  delete the original m",
    ],
    fields: [
      {
        name: "ops",
        label: "Operations",
        type: "lines",
        rows: 4,
        hint: "One per line, like insert 40, search 12 or delete 50.",
      },
      {
        name: "start",
        label: "Keys already in the tree",
        type: "text",
        hint: "Inserted in this order. May be empty.",
      },
    ],
    presets: [
      { label: "Search and insert", raw: { start: tree, ops: "search 43\ninsert 65" } },
      { label: "Delete a leaf", raw: { start: tree, ops: "delete 12" } },
      { label: "Delete with one child", raw: { start: tree, ops: "delete 30" } },
      { label: "Delete with two children", raw: { start: tree, ops: "delete 50" } },
      {
        label: "Inserted in order",
        raw: { start: "", ops: "insert 1\ninsert 2\ninsert 3\ninsert 4\nsearch 4" },
      },
    ],
    parseInput,
    generateSteps,
  };
})());
