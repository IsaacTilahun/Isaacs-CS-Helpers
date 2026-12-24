/* AVL insertion with heights, balance factors and rotations. No DOM. */
const AvlTree = (VISUALIZATIONS.AvlTree = (() => {
  const parseKeys = (text, what, limit) => {
    const parts = String(text ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    if (parts.length > limit) return { error: `${what} has ${parts.length} keys. The limit is ${limit}.` };
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return { error: `"${p.slice(0, 12)}" is not a whole number.` };
      if (+p > 999) return { error: `${p.slice(0, 12)} is too big. Use 0 to 999.` };
    }
    return { keys: parts.map(Number) };
  };
  const parseInput = (raw) => {
    const start = parseKeys(raw.start, "The starting tree", 100);
    if (start.error) return { ok: false, error: start.error };
    const insert = parseKeys(raw.insert, "The insertion list", 100);
    if (insert.error) return { ok: false, error: insert.error };
    if (!insert.keys.length) return { ok: false, error: "Enter at least one key to insert, for example 5." };
    return { ok: true, input: { start: start.keys, insert: insert.keys } };
  };

  const h = (t) => (t ? t.height : 0);
  const balance = (t) => h(t.left) - h(t.right);
  const update = (t) => (t.height = 1 + Math.max(h(t.left), h(t.right)));
  const rotateRight = (y) => {
    const x = y.left;
    y.left = x.right;
    x.right = y;
    update(y);
    update(x);
    return x;
  };
  const rotateLeft = (x) => {
    const y = x.right;
    x.right = y.left;
    y.left = x;
    update(x);
    update(y);
    return y;
  };
  const clone = (t) =>
    t && { id: t.id, key: t.key, height: t.height, left: clone(t.left), right: clone(t.right) };

  const minus = (number) => String(number).replace("-", "\u2212");

  const generateSteps = ({ start, insert }) => {
    const steps = [];
    let root = null;
    let quiet = true;
    let key = null;
    let done = [];
    let stale = []; // ids of nodes whose balance factor has not been worked out again yet
    const push = (phase, codeLine, caption, marks = {}) => {
      if (quiet) return;
      steps.push({
        caption,
        codeLine,
        state: {
          phase,
          key,
          tree: clone(root),
          done: done.slice(),
          pending: insert.slice(done.length + (key === null ? 0 : 1)),
          marks: { active: [], done: [], error: [], edges: [], ...marks },
          kind: marks.kind || "",
          stale,
        },
      });
    };

    const add = (k) => {
      key = k;
      const path = []; // [node, "left" | "right"] from the root down
      const ids = () => path.map(([nd]) => nd.id);
      let at = root;
      while (at) {
        const nd = at;
        if (k === nd.key) {
          push("compare", 1, `${k} is already in the tree, so nothing changes.`, {
            active: [nd.id],
            done: ids(),
          });
          return;
        }
        const side = k < nd.key ? "left" : "right";
        push("compare", 1, `${k} is ${side === "left" ? "less" : "greater"} than ${nd.key}, so go ${side}.`, {
          active: [nd.id],
          done: ids(),
        });
        path.push([nd, side]);
        at = nd[side];
      }
      const leaf = { id: k, key: k, height: 1, left: null, right: null };
      if (path.length) path[path.length - 1][0][path[path.length - 1][1]] = leaf;
      else root = leaf;
      stale = ids();
      push(
        "insert",
        1,
        path.length
          ? `There is nothing here, so ${k} becomes the ${path[path.length - 1][1]} child of ${
              path[path.length - 1][0].key
            }.`
          : `The tree is empty, so ${k} becomes the root.`,
        { active: [k], done: ids() }
      );

      for (let i = path.length - 1; i >= 0; i--) {
        const [z, side] = path[i];
        const old = z.height;
        update(z);
        stale = ids().slice(0, i);
        const b = balance(z);
        const heights = [h(z.left), h(z.right)];
        const why = `left height ${heights[0]}, right height ${heights[1]}, so ${heights[0]} \u2212 ${
          heights[1]
        } = ${minus(b)}`;
        const replace = (sub) => {
          if (i === 0) root = sub;
          else path[i - 1][0][path[i - 1][1]] = sub;
        };
        if (Math.abs(b) <= 1) {
          const same = old === z.height;
          if (same) stale = [];
          push(
            "walk",
            3,
            `Back up at ${z.key}: ${why}. That is allowed.${
              same ? " Its height did not change, so nothing above it can change either." : ""
            }`,
            { active: [z.id] }
          );
          if (same) return;
          continue;
        }
        const y = z[side];
        const inner = path[i + 1][1];
        const x = y[inner];
        const kind = `${side}-${inner}`;
        const trio = { done: [y.id, x.id], error: [z.id], edges: [y.id, x.id], kind };
        push(
          "unbalanced",
          4,
          `At ${z.key}: ${why}. It leans too far. The path to ${k} goes ${side} then ${inner}: the ${kind} case.`,
          trio
        );
        const turn = (nd, dir) => (dir === "right" ? rotateRight(nd) : rotateLeft(nd));
        const away = side === "left" ? "right" : "left";
        if (side !== inner) {
          const moved = side === "left" ? x.left : x.right;
          z[side] = turn(y, side);
          update(z);
          push(
            "rotate",
            6,
            `First rotate ${y.key} ${side}, so ${x.key} moves above it.${
              moved ? ` ${moved.key}, which was between them, becomes a child of ${y.key}.` : ""
            } The path is straight now, so one more rotation fixes it.`,
            { ...trio, active: [x.id, y.id], done: [], edges: [x.id, y.id] }
          );
        }
        const top = z[side];
        const moved = top[away];
        stale = [];
        replace(turn(z, away));
        push(
          "rotate",
          side === inner ? 5 : 7,
          `Rotate ${z.key} ${away}: ${top.key} moves up and ${z.key} becomes its ${away} child.${
            moved ? ` ${moved.key} sits between them in order, so it moves across to ${z.key}.` : ""
          }`,
          { active: [top.id, z.id], done: [side === inner ? x.id : y.id], edges: [z.id], kind }
        );
        push(
          "fixed",
          8,
          `The subtree is balanced and back to height ${top.height}, the same as before the insertion. Nothing above it needs checking.`,
          { done: [top.id, x.id, y.id, z.id] }
        );
        return;
      }
    };

    start.forEach(add);
    quiet = false;
    key = null;
    push(
      "start",
      undefined,
      root
        ? `The tree starts out balanced. Next: insert ${Draw.some(
            insert
          )}. The number above each node is its balance factor.`
        : `Start with an empty tree and insert ${Draw.some(insert)}.`
    );
    for (const k of insert) {
      add(k);
      key = null;
      done.push(k);
    }
    push(
      "end",
      undefined,
      `Done. Every balance factor is \u22121, 0 or 1, and the tree has height ${h(root)}.`
    );
    return steps;
  };

  return {
    colours: {
      active: "Being compared, updated or rotated",
      done: "On the path",
      error: "Balance factor out of range",
    },
    pseudocode: [
      "insert as in a plain BST",
      "for each ancestor z, from the bottom up:",
      "  update height and balance factor of z",
      "  if the balance factor is 2 or -2:",
      "    straight path: rotate z the other way",
      "    bent path: rotate the child first,",
      "      then rotate z",
      "    stop: the old height is restored",
    ],
    fields: [
      { name: "insert", label: "Insert, in this order", type: "text", hint: "Whole numbers from 0 to 999." },
      {
        name: "start",
        label: "Keys already in the tree",
        type: "text",
        hint: "Inserted first, without being shown. May be empty.",
      },
    ],
    presets: [
      { label: "The smallest case", raw: { start: "30 20", insert: "10" } },
      { label: "Left-left", raw: { start: "50 30 70 20 40", insert: "10" } },
      { label: "Right-right", raw: { start: "30 10 50 40 60", insert: "70" } },
      { label: "Left-right", raw: { start: "50 20 70 10 40", insert: "30" } },
      { label: "Right-left", raw: { start: "30 10 60 40 70", insert: "50" } },
      { label: "Already sorted", raw: { start: "", insert: "1 2 3 4 5 6 7" } },
      { label: "Deep imbalance", raw: { start: "50 25 75 12 37 62 87 6 18 31", insert: "3 1" } },
    ],
    parseInput,
    generateSteps,
    balance,
  };
})());
