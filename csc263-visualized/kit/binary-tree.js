/*
 * Draws a binary search tree. x is the in-order position, so a key is always
 * to the right of everything smaller than it.
 * Nodes look like {id, key, left, right} with null for a missing child.
 */
const BinaryTree = (() => {
  const inorder = (t, out = []) => {
    if (t) {
      inorder(t.left, out);
      out.push(t);
      inorder(t.right, out);
    }
    return out;
  };

  /**
   * tones: {id: tone}, notes: {id: string}, edges: {childId: tone}
   * slots reserves horizontal room so the drawing does not resize every step.
   */
  const draw = (
    root,
    { tones = {}, notes = {}, edges = {}, slots = 7, levels = 4, floating = null, label = "Tree" } = {}
  ) => {
    const list = inorder(root);
    const gap = 38;
    const vgap = 66;
    const pad = 34;
    const count = Math.max(slots, list.length);
    const shift = ((count - list.length) * gap) / 2;
    const xy = new Map();
    list.forEach((nd, i) => xy.set(nd.id, { x: pad + shift + i * gap }));
    let deepest = 0;
    const walk = (nd, d) => {
      if (!nd) return;
      xy.get(nd.id).y = 40 + d * vgap;
      deepest = Math.max(deepest, d);
      walk(nd.left, d + 1);
      walk(nd.right, d + 1);
    };
    walk(root, 0);
    const w = pad * 2 + (count - 1) * gap;
    const h = 72 + Math.max(levels - 1, deepest) * vgap;
    let lines = "";
    let nodes = "";
    for (const nd of list) {
      const p = xy.get(nd.id);
      for (const c of [nd.left, nd.right]) {
        if (!c) continue;
        const q = xy.get(c.id);
        lines += Draw.edge({
          k: "e" + c.id,
          x1: p.x,
          y1: p.y,
          x2: q.x,
          y2: q.y,
          r1: 20,
          r2: 20,
          tone: edges[c.id],
        });
      }
      nodes += Draw.node({
        k: "n" + nd.id,
        x: p.x,
        y: p.y,
        t: nd.key,
        tone: tones[nd.id],
        note: notes[nd.id],
        noteAt: "top",
      });
    }
    if (floating !== null)
      nodes += Draw.node({ k: "floating", x: w - 26, y: 26, t: floating, tone: "active" });
    if (!list.length)
      nodes += Draw.text({ k: "none", x: w / 2, y: 40, t: "empty tree", anchor: "middle", cls: "dim" });
    return { html: Draw.svg(w, h, lines + nodes, { label }), w };
  };

  return { draw, inorder };
})();
