/* Inserting into and deleting from a linked list, one link at a time. */
const LinkedList = (VISUALIZATIONS.LinkedList = (() => {
  const CODE = {
    insert: [
      "def insert(self, index, item):",
      "    new = Node(item)",
      "    if index == 0:",
      "        new.next = self.first",
      "        self.first = new",
      "        return",
      "    curr = self.first",
      "    for _ in range(index - 1):",
      "        curr = curr.next",
      "    new.next = curr.next",
      "    curr.next = new",
    ],
    wrong: [
      "def insert(self, index, item):",
      "    new = Node(item)",
      "    curr = self.first",
      "    for _ in range(index - 1):",
      "        curr = curr.next",
      "    curr.next = new",
      "    new.next = curr.next   # too late",
    ],
    delete: [
      "def delete(self, index):",
      "    if index == 0:",
      "        self.first = self.first.next",
      "        return",
      "    curr = self.first",
      "    for _ in range(index - 1):",
      "        curr = curr.next",
      "    curr.next = curr.next.next",
    ],
  };
  return {
    colours: { active: "Where the code is now", done: "The new node", error: "Going wrong" },
    codeTitle: "Code",
    pseudocode: ({ op }) => CODE[op],
    fields: [
      {
        name: "items",
        label: "Items in the list",
        type: "text",
        hint: "Whole numbers, separated by spaces.",
      },
      {
        name: "op",
        label: "What to do",
        type: "select",
        options: [
          ["insert", "Insert"],
          ["wrong", "Insert, links in the wrong order"],
          ["delete", "Delete"],
        ],
      },
      { name: "index", label: "Position", type: "text", numeric: true, hint: "0 is the first." },
      { name: "item", label: "New item", type: "text", numeric: true, when: ["op", "insert", "wrong"] },
    ],
    presets: [
      { label: "Insert in the middle", raw: { items: "4 8 15 23", op: "insert", index: "2", item: "9" } },
      { label: "Insert at the front", raw: { items: "4 8 15 23", op: "insert", index: "0", item: "9" } },
      { label: "Delete", raw: { items: "4 8 15 23", op: "delete", index: "2", item: "" } },
      { label: "Wrong order", raw: { items: "4 8 15 23", op: "wrong", index: "2", item: "9" } },
    ],
    parseInput(raw) {
      const items = Parse.numbers(raw.items, { min: 1, max: 100, lo: -99, hi: 999 });
      if (items.error) return { ok: false, error: items.error };
      const n = items.value.length;
      const lo = raw.op === "wrong" ? 1 : 0;
      const index = Parse.whole(raw.index, { name: "The position", lo, hi: raw.op === "delete" ? n - 1 : n });
      if (index.error) return { ok: false, error: index.error };
      const item =
        raw.op === "delete"
          ? { value: null }
          : Parse.whole(raw.item, { name: "The new item", lo: -99, hi: 999 });
      return item.error
        ? { ok: false, error: item.error }
        : { ok: true, input: { items: items.value, op: raw.op, index: index.value, item: item.value } };
    },
    generateSteps({ items, op, index, item }) {
      // Nodes keep their place on screen; next is the id of another node.
      const nodes = items.map((v, i) => ({ id: i, v, next: i + 1 < items.length ? i + 1 : null }));
      let first = 0;
      let curr = null;
      let hot = null;
      let fresh = null;
      const reach = () => {
        const out = [];
        for (let i = first; i !== null && !out.includes(i); i = nodes[i].next) out.push(i);
        return out;
      };
      const { steps, say } = Track(() => ({ nodes, first, curr, hot, fresh, index, reach: reach(), op }));
      const NEW = items.length;
      const label = (i) => (i === null ? "None" : nodes[i].v);
      say(
        op === "delete"
          ? `Delete the item at position ${index}. Only links change. Nothing is shifted.`
          : op === "wrong"
          ? `What if you change the two links in the wrong order? Insert ${item} at position ${index}.`
          : `Insert ${item} at position ${index}. Only links change. Nothing is shifted.`,
        {},
        1
      );
      if (op !== "delete") {
        nodes.push({ id: NEW, v: item, next: null });
        fresh = NEW;
        say(`Make a node for ${item}. It is not part of the list yet.`, {}, 2);
      }
      if (index === 0) {
        if (op === "delete") {
          const old = first;
          first = nodes[first].next;
          hot = "first";
          say(
            `Point first at the second node. ${nodes[old].v} can no longer be reached, so it is gone.`,
            {},
            3
          );
        } else {
          nodes[NEW].next = first;
          hot = NEW;
          say(`Point the new node at the old first one, ${label(first)}.`, {}, 4);
          first = NEW;
          hot = "first";
          say("Now point first at the new node.", {}, 5);
        }
      } else {
        const line = { insert: [7, 9, 10, 11], wrong: [3, 5, 6, 7], delete: [5, 7, 8] }[op];
        curr = first;
        say(`Walk to the node just before position ${index}. Start at the first one.`, {}, line[0]);
        for (let i = 0; i < index - 1; i++) {
          curr = nodes[curr].next;
          say(`Follow next to ${nodes[curr].v}.`, {}, line[1]);
        }
        hot = op === "insert" ? NEW : curr;
        if (op === "delete") {
          const gone = nodes[curr].next;
          nodes[curr].next = nodes[gone].next;
          say(
            `Point ${nodes[curr].v} past ${nodes[gone].v}, at ${label(nodes[gone].next)}. Nothing leads to ${
              nodes[gone].v
            } any more.`,
            {},
            line[2]
          );
        } else if (op === "insert") {
          nodes[NEW].next = nodes[curr].next;
          say(
            `First point the new node at what comes after ${nodes[curr].v}: ${label(nodes[curr].next)}.`,
            {},
            line[2]
          );
          nodes[curr].next = NEW;
          hot = curr;
          say(`Then point ${nodes[curr].v} at the new node.`, {}, line[3]);
        } else {
          const lost = nodes[curr].next;
          nodes[curr].next = NEW;
          say(
            lost === null
              ? `Point ${nodes[curr].v} at the new node. It was the last one, so nothing is lost here.`
              : `Point ${nodes[curr].v} at the new node first. Now nothing leads to ${nodes[lost].v} or anything after it.`,
            {},
            line[2]
          );
          nodes[NEW].next = nodes[curr].next;
          hot = NEW;
          say(
            `new.next = curr.next runs too late. curr.next is already ${item}, so ${item} points at itself and the list never ends.`,
            { loop: true },
            line[3]
          );
        }
      }
      curr = null;
      hot = null;
      const list = Draw.some(reach().map((i) => nodes[i].v));
      say(
        op === "wrong"
          ? "Always set the new node's link before you change the old one."
          : `The list is now ${list || "empty"}.`,
        { loop: op === "wrong" }
      );
      return steps;
    },
  };
})());
