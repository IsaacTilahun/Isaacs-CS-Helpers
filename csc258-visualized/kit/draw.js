/*
 * Drawing helpers. Every function returns a string of SVG or HTML and touches
 * no DOM, so views can be rendered and checked in Node as well as a browser.
 *
 * Shared vocabulary:
 *   k     a stable key. The player matches elements by key between steps, which
 *         is what lets it animate only the things that changed.
 *   tone  "active" (happening now), "done" (settled), "error" (conflict),
 *         or "mute" (out of play).
 *
 * @typedef {{state: any, caption: string, codeLine?: number}} Step
 *   state is a full snapshot, never a diff. codeLine is 1-based.
 */
/* Every *.steps.js file adds its visualization here by name. */
const VISUALIZATIONS = {};

const Draw = (() => {
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const tc = (tone) => (tone ? ` t-${tone}` : "");
  const n = (v) => Math.round(v * 100) / 100;
  const at = (x, y) => `style="transform:translate(${n(x)}px,${n(y)}px)"`;
  const key = (k) => (k === undefined ? "" : ` data-k="${esc(k)}"`);

  /** An SVG that shrinks with its panel but scrolls before it gets illegible. */
  const svg = (w, h, body, { label = "", min = 0.86 } = {}) =>
    `<div class="scroll"><svg viewBox="0 0 ${n(w)} ${n(h)}" style="max-width:${n(w)}px;min-width:${n(Math.min(w, Math.max(w * min, Math.min(w, 300))))}px" ${
      label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`
    }>${body}</svg></div>`;

  /** A titled region of the stage. */
  const panel = (title, body, { k = title, w, grow = false, note = "" } = {}) =>
    `<figure class="panel"${key("panel-" + k)} style="${w ? `flex-basis:${n(w)}px;` : ""}${grow ? "flex-grow:1;" : ""}">` +
    (title ? `<figcaption>${esc(title)}${note ? ` <span>${esc(note)}</span>` : ""}</figcaption>` : "") +
    `${body}</figure>`;

  const lines = (t, x, y, lh, attrs = "") => {
    const list = Array.isArray(t) ? t : [t];
    return list
      .map((s, i) => `<text x="${n(x)}" y="${n(y + (i - (list.length - 1) / 2) * lh)}" dy=".35em" ${attrs}>${esc(s)}</text>`)
      .join("");
  };

  /** A rectangle with centred text. t may be an array for several lines. */
  const cell = ({ k, x, y, w = 44, h = 36, t = "", tone, cls = "", align = "middle", tag }) =>
    `<g${key(k)} class="cell ${cls}${tc(tone)}" ${at(x, y)}><rect width="${n(w)}" height="${n(h)}"/>` +
    lines(t, align === "start" ? 10 : w / 2, h / 2, 17, `text-anchor="${align}"`) +
    (tag ? `<text class="tag" x="${n(w / 2)}" y="-7" text-anchor="middle">${esc(tag)}</text>` : "") +
    `</g>`;

  /** A circle with centred text and an optional small note beside it. */
  const node = ({ k, x, y, r = 20, t = "", tone, cls = "", note, noteAt = "right", ring }) => {
    const spot = { right: [r + 5, 0, "start"], left: [-r - 5, 0, "end"], top: [0, -r - 10, "middle"], bottom: [0, r + 12, "middle"] }[noteAt];
    return (
      `<g${key(k)} class="node ${cls}${tc(tone)}" ${at(x, y)}><circle r="${n(r)}"/>` +
      (ring ? `<circle class="ring" r="${n(r - 4)}"/>` : "") +
      lines(t, 0, 0, 14, `text-anchor="middle"`) +
      (note !== undefined && note !== ""
        ? `<text class="note" x="${n(spot[0])}" y="${n(spot[1])}" dy=".35em" text-anchor="${spot[2]}">${esc(note)}</text>`
        : "") +
      `</g>`
    );
  };

  const head = (x, y, ux, uy, s = 9) =>
    `<path class="head" d="M${n(x)} ${n(y)}L${n(x - ux * s - uy * s * 0.5)} ${n(y - uy * s + ux * s * 0.5)}L${n(x - ux * s + uy * s * 0.5)} ${n(y - uy * s - ux * s * 0.5)}Z"/>`;

  /** A line between two points, trimmed by r1 and r2, optionally bent. */
  const edge = ({ k, x1, y1, x2, y2, r1 = 0, r2 = 0, bend = 0, arrow = false, tone, dash = false, t, tAt = 0.5, cls = "" }) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const cx = (x1 + x2) / 2 - (dy / len) * bend, cy = (y1 + y2) / 2 + (dx / len) * bend;
    const l1 = Math.hypot(cx - x1, cy - y1) || 1, l2 = Math.hypot(x2 - cx, y2 - cy) || 1;
    const sx = x1 + ((cx - x1) / l1) * r1, sy = y1 + ((cy - y1) / l1) * r1;
    const ux = (x2 - cx) / l2, uy = (y2 - cy) / l2;
    const ex = x2 - ux * r2, ey = y2 - uy * r2;
    const cut = arrow ? 7 : 0;
    const q = tAt, p = 1 - q;
    // A label would cover a short edge completely, so it sits beside it instead.
    const lift = Math.hypot(ex - sx, ey - sy) < 58 ? 13 : 0, side = dx < 0 || (dx === 0 && dy < 0) ? -1 : 1;
    const lx = p * p * sx + 2 * p * q * cx + q * q * ex + (dy / len) * lift * side;
    const ly = p * p * sy + 2 * p * q * cy + q * q * ey - (dx / len) * lift * side;
    return (
      `<g${key(k)} class="edge ${cls}${tc(tone)}${dash ? " dash" : ""}">` +
      `<path class="wire" d="M${n(sx)} ${n(sy)}Q${n(cx)} ${n(cy)} ${n(ex - ux * cut)} ${n(ey - uy * cut)}"/>` +
      (arrow ? head(ex, ey, ux, uy) : "") +
      (t !== undefined && t !== "" ? `<text x="${n(lx)}" y="${n(ly)}" dy=".35em" text-anchor="middle">${esc(t)}</text>` : "") +
      `</g>`
    );
  };

  /** A polyline through pts ([x, y] pairs) with an optional arrowhead. */
  const wire = ({ k, pts, arrow = false, tone, dash = false, cls = "" }) => {
    const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1];
    const l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l;
    const p = pts.map((q) => q.slice());
    if (arrow) p[p.length - 1] = [bx - ux * 7, by - uy * 7];
    return `<g${key(k)} class="edge ${cls}${tc(tone)}${dash ? " dash" : ""}"><path class="wire" d="M${p
      .map((q) => `${n(q[0])} ${n(q[1])}`)
      .join("L")}"/>${arrow ? head(bx, by, ux, uy) : ""}</g>`;
  };

  const text = ({ k, x, y, t, anchor = "start", cls = "", tone }) =>
    `<text${key(k)} class="label ${cls}${tc(tone)}" x="${n(x)}" y="${n(y)}" dy=".35em" text-anchor="${anchor}">${esc(t)}</text>`;

  /** An HTML table. A cell is a string or {t, tone}. */
  const table = ({ cols, rows, empty = "", cls = "" }) => {
    const td = (c) => {
      const o = c !== null && typeof c === "object" ? c : { t: c };
      return `<td class="${tc(o.tone).trim()}">${esc(o.t)}</td>`;
    };
    return (
      `<div class="scroll"><table class="${cls}"><thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>` +
      (rows.length
        ? rows.map((r, i) => `<tr${key(r.k ?? "r" + i)} class="${tc(r.tone).trim()}">${r.cells.map(td).join("")}</tr>`).join("")
        : `<tr data-k="empty"><td class="empty" colspan="${cols.length}">${esc(empty || "Empty")}</td></tr>`) +
      `</tbody></table></div>`
    );
  };

  /** Label and value pairs. A value is a string or {t, tone}. */
  const facts = (pairs) =>
    `<dl class="facts">${pairs
      .map(([label, v]) => {
        const o = v !== null && typeof v === "object" ? v : { t: v };
        return `<div data-k="${esc(label)}" class="${tc(o.tone).trim()}"><dt>${esc(label)}</dt><dd>${esc(o.t)}</dd></div>`;
      })
      .join("")}</dl>`;

  /** A row of boxed items, for queues, stacks and sets. */
  const chips = (items, empty = "empty") =>
    `<div class="chips">${
      items.length
        ? items
            .map((c, i) => {
              const o = typeof c === "object" ? c : { t: c };
              return `<span data-k="${esc(o.k ?? o.t + "-" + i)}" class="chip${tc(o.tone)}">${esc(o.t)}</span>`;
            })
            .join("")
        : `<span class="empty">${esc(empty)}</span>`
    }</div>`;

  /**
   * Tidy-enough tree layout: leaves sit side by side and parents are centred.
   * Returns a Map from node to {x, depth} in units of one leaf.
   */
  const layoutTree = (root, childrenOf) => {
    const pos = new Map();
    let next = 0;
    let depthMax = 0;
    const visit = (nd, depth) => {
      depthMax = Math.max(depthMax, depth);
      const kids = childrenOf(nd);
      kids.forEach((c) => visit(c, depth + 1));
      const x = kids.length ? (pos.get(kids[0]).x + pos.get(kids[kids.length - 1]).x) / 2 : next++;
      pos.set(nd, { x, depth });
    };
    if (root) visit(root, 0);
    return { pos, width: next, depth: depthMax };
  };

  return { esc, svg, panel, cell, node, edge, wire, text, table, facts, chips, layoutTree };
})();
