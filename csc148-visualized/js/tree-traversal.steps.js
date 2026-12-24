/* Walk a tree in one of four orders. The tree is typed level by level. */
const TreeTraversal = (VISUALIZATIONS.TreeTraversal = (() => {
  const ORDERS = { pre: "Preorder", in: "Inorder", post: "Postorder", level: "Level order" };
  const CODE = {
    pre: [
      "def preorder(t):",
      "    if t is None: return",
      "    visit(t)",
      "    preorder(t.left)",
      "    preorder(t.right)",
    ],
    in: [
      "def inorder(t):",
      "    if t is None: return",
      "    inorder(t.left)",
      "    visit(t)",
      "    inorder(t.right)",
    ],
    post: [
      "def postorder(t):",
      "    if t is None: return",
      "    postorder(t.left)",
      "    postorder(t.right)",
      "    visit(t)",
    ],
    level: [
      "def level_order(t):",
      "    queue = [t]",
      "    while queue:",
      "        t = queue.pop(0)",
      "        visit(t)",
      "        add t's children to queue",
    ],
  };
  return {
    colours: {
      active: "Being visited",
      done: "Visited",
      ring: "Double circle: started, not finished",
    },
    ORDERS,
    pseudocode: ({ order }) => CODE[order],
    fields: [
      {
        name: "tree",
        label: "Tree, level by level",
        type: "text",
        hint: "Use - for a missing node, such as A B C - D.",
      },
      { name: "order", label: "Order", type: "select", options: Object.entries(ORDERS) },
    ],
    presets: [
      ...Object.entries(ORDERS).map(([k, l]) => ({
        label: l,
        raw: { tree: "F B G A D - I - - C E - - H", order: k },
      })),
      { label: "Lopsided", raw: { tree: "A B - C - - - D", order: "in" } },
    ],
    parseInput(raw) {
      const t = String(raw.tree ?? "")
        .replace(/\u2212/g, "-")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean);
      if (!t.length) return { ok: false, error: "Enter at least one node, the root." };
      const over =
        Parse.over(t.length, 1023, "places") || Parse.over(t.filter((x) => x !== "-").length, 100, "nodes");
      if (over) return { ok: false, error: over };
      const odd = t.find((x) => !/^(-|\w{1,3})$/.test(x));
      if (odd)
        return {
          ok: false,
          error: `Cannot read "${odd.slice(0, 12)}". Use up to 3 letters or digits, or - for a missing node.`,
        };
      const slots = t.map((x) => (x === "-" ? null : x));
      if (!slots[0]) return { ok: false, error: "The first place is the root, so it cannot be empty." };
      const orphan = slots.findIndex((x, i) => i && x && !slots[(i - 1) >> 1]);
      return orphan > 0
        ? { ok: false, error: `${slots[orphan]} has no parent. The place above it is empty.` }
        : { ok: true, input: { slots, order: raw.order } };
    },
    generateSteps({ slots, order }) {
      const out = [];
      const open = [];
      const done = [];
      let now = null;
      let queue = null;
      let visiting = false;
      const { steps, say } = Track(() => ({ slots, order, out, open, done, now, queue, visiting }));
      const kids = (i) => [2 * i + 1, 2 * i + 2].map((c) => (slots[c] ? c : null));
      if (order === "level") {
        queue = [0];
        say("Put the root in a queue. Whatever is at the front gets visited next.", {}, 2);
        while (queue.length) {
          now = queue.shift();
          out.push(now);
          visiting = true;
          const add = kids(now).filter((c) => c !== null);
          queue.push(...add);
          say(
            `Visit ${slots[now]}.${
              add.length
                ? ` Its ${add.length > 1 ? "children" : "child"} ${add
                    .map((c) => slots[c])
                    .join(" and ")} join${add.length > 1 ? "" : "s"} the back of the queue.`
                : " It has no children."
            }`,
            {},
            5
          );
          done.push(now);
        }
      } else {
        const rule = {
          pre: "before going into its subtrees",
          in: "after its left subtree and before its right one",
          post: "after both of its subtrees",
        }[order];
        say(`Visit each node ${rule}. The walk itself always goes left first.`, {}, 1);
        const whyNow = (left, right) => {
          const isDone = order === "in" ? left === null : left === null && right === null;
          if (order === "in")
            return isDone
              ? "Nothing on its left, so visit it now."
              : "Its left side is finished, so visit it now.";
          return isDone
            ? "Nothing below it, so visit it now."
            : "Everything below it is finished, so visit it now.";
        };
        /** Preorder visits on arrival, so say how the walk got here. */
        const arrive = (i) => {
          const last = out.at(-1);
          const parent = (i - 1) >> 1;
          if (last === undefined) return `Start at ${slots[i]} and visit it at once.`;
          const side = i % 2 ? "left" : "right";
          return last === parent
            ? `Go ${side} to ${slots[i]} and visit it at once.`
            : `Nothing is left below ${slots[last]}, so go back up to ${slots[parent]}, then ${side}. Visit ${slots[i]}.`;
        };
        const visit = (i) => {
          visiting = true;
          now = i;
          const [l, r] = kids(i);
          const why = order === "pre" ? arrive(i) : `${slots[i]}: ${whyNow(l, r)}`;
          out.push(i);
          say(why, {}, { pre: 3, in: 4, post: 5 }[order]);
          visiting = false;
        };
        const walk = (i) => {
          open.push(i);
          now = i;
          const [l, r] = kids(i);
          if (order === "pre") visit(i);
          else if ((order === "in" && l !== null) || (order === "post" && (l !== null || r !== null)))
            say(
              `Reach ${slots[i]}, but do not visit it yet. Go ${l !== null ? "left" : "right"} first.`,
              {},
              l !== null ? 3 : 4
            );
          if (l !== null) walk(l);
          if (order === "in") visit(i);
          if (r !== null) walk(r);
          if (order === "post") visit(i);
          open.pop();
          done.push(i);
        };
        walk(0);
      }
      now = null;
      visiting = false;
      say(
        `${ORDERS[order]}: ${Draw.some(
          out.map((i) => slots[i]),
          20,
          " "
        )}.`
      );
      return steps;
    },
  };
})());
