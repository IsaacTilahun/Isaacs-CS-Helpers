/*
 * Drawing helpers. Every function returns a string of SVG or HTML and touches
 * no DOM, so views can be rendered and checked in Node as well as a browser.
 *
 * Shared vocabulary:
 *   k     a stable key. The player matches elements by key between steps, which
 *         is what lets it animate only the things that changed.
 *   tone  "active" (happening now), "done" (settled), "error" (a problem),
 *         "b" or "bsoft" (a second group), or "mute" (out of play). A topic says
 *         what each one means there in its `colours`, shown under the drawing.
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
  /** The first tone that applies: tone({ error: isBroken, active: i === s.now }) */
  const tone = (rules) => Object.keys(rules).find((name) => rules[name]) || "";
  const n = (v) => Math.round(v * 100) / 100;
  const at = (x, y) => `style="transform:translate(${n(x)}px,${n(y)}px)"`;
  const key = (k) => (k === undefined ? "" : ` data-k="${esc(k)}"`);

  /** An SVG that shrinks with its panel but scrolls before it gets illegible. */
  const svg = (w, h, body, { label = "", min = 0.7 } = {}) =>
    `<div class="scroll"><svg viewBox="0 0 ${n(w)} ${n(h)}" style="width:${n(w)}px;min-width:${n(
      Math.min(w, Math.max(w * min, Math.min(w, 300)))
    )}px" ${label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`}>${body}</svg></div>`;

  /** One picture on its own, with no title: the usual case. */
  const pic = (w, h, body, label = "Diagram", min) =>
    `<figure class="panel" data-k="pic">${svg(w, h, body, { label, min })}</figure>`;

  /** A titled region of the stage. A width over 1000 gives it a row of its own. */
  const panel = (title, body, { k = title, w = 0, grow = false, note = "" } = {}) =>
    (w > 1000 ? `<i class="break" data-k="break-${esc(k)}"></i>` : "") +
    `<figure class="panel"${key("panel-" + k)}${grow ? ` style="flex-grow:1"` : ""}>` +
    (title ? `<figcaption>${esc(title)}${note ? ` <span>${esc(note)}</span>` : ""}</figcaption>` : "") +
    `${body}</figure>` +
    (w > 1000 ? `<i class="break" data-k="break2-${esc(k)}"></i>` : "");

  /** One line of text, or several if t is an array, centred on y. */
  const lines = (t, x, y, lineHeight, anchor = "middle") => {
    const list = Array.isArray(t) ? t : [t];
    const top = y - ((list.length - 1) / 2) * lineHeight;
    return list
      .map(
        (line, i) =>
          `<text x="${n(x)}" y="${n(top + i * lineHeight)}" dy=".35em" text-anchor="${anchor}">${esc(
            line
          )}</text>`
      )
      .join("");
  };

  /** A rectangle with centred text. t may be an array for several lines. */
  const cell = ({ k, x, y, w = 44, h = 36, t = "", tone, cls = "", align = "middle", tag }) =>
    `<g${key(k)} class="cell ${cls}${tc(tone)}" ${at(x, y)}><rect width="${n(w)}" height="${n(h)}"/>` +
    lines(t, align === "start" ? 10 : w / 2, h / 2, 17, align) +
    (tag ? `<text class="tag" x="${n(w / 2)}" y="-7" text-anchor="middle">${esc(tag)}</text>` : "") +
    `</g>`;

  /** A circle with centred text and an optional small note beside it. */
  const node = ({ k, x, y, r = 20, t = "", tone, cls = "", note, noteAt = "right", ring }) => {
    const spot = {
      right: [r + 5, 0, "start"],
      left: [-r - 5, 0, "end"],
      top: [0, -r - 10, "middle"],
      bottom: [0, r + 12, "middle"],
    }[noteAt];
    return (
      `<g${key(k)} class="node ${cls}${tc(tone)}" ${at(x, y)}><circle r="${n(r)}"/>` +
      (ring ? `<circle class="ring" r="${n(r - 4)}"/>` : "") +
      lines(t, 0, 0, 14) +
      (note !== undefined && note !== ""
        ? `<text class="note" x="${n(spot[0])}" y="${n(spot[1])}" dy=".35em" text-anchor="${spot[2]}">${esc(
            note
          )}</text>`
        : "") +
      `</g>`
    );
  };

  const head = (x, y, ux, uy, s = 9) =>
    `<path class="head" d="M${n(x)} ${n(y)}L${n(x - ux * s - uy * s * 0.5)} ${n(
      y - uy * s + ux * s * 0.5
    )}L${n(x - ux * s + uy * s * 0.5)} ${n(y - uy * s - ux * s * 0.5)}Z"/>`;

  /** A line between two points, trimmed by r1 and r2, optionally bent. */
  const edge = ({
    k,
    x1,
    y1,
    x2,
    y2,
    r1 = 0,
    r2 = 0,
    bend = 0,
    arrow = false,
    tone,
    dash = false,
    t,
    tAt = 0.5,
    cls = "",
  }) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const cx = (x1 + x2) / 2 - (dy / len) * bend;
    const cy = (y1 + y2) / 2 + (dx / len) * bend;
    const l1 = Math.hypot(cx - x1, cy - y1) || 1;
    const l2 = Math.hypot(x2 - cx, y2 - cy) || 1;
    const sx = x1 + ((cx - x1) / l1) * r1;
    const sy = y1 + ((cy - y1) / l1) * r1;
    const ux = (x2 - cx) / l2;
    const uy = (y2 - cy) / l2;
    const ex = x2 - ux * r2;
    const ey = y2 - uy * r2;
    const cut = arrow ? 7 : 0;
    const q = tAt;
    const p = 1 - q;
    // A label would cover a short edge completely, so it sits beside it instead.
    const lift = Math.hypot(ex - sx, ey - sy) < 58 ? 13 : 0;
    const side = dx < 0 || (dx === 0 && dy < 0) ? -1 : 1;
    const lx = p * p * sx + 2 * p * q * cx + q * q * ex + (dy / len) * lift * side;
    const ly = p * p * sy + 2 * p * q * cy + q * q * ey - (dx / len) * lift * side;
    return (
      `<g${key(k)} class="edge ${cls}${tc(tone)}${dash ? " dash" : ""}">` +
      `<path class="wire" d="M${n(sx)} ${n(sy)}Q${n(cx)} ${n(cy)} ${n(ex - ux * cut)} ${n(
        ey - uy * cut
      )}"/>` +
      `<path class="near" d="M${n(sx)} ${n(sy)}Q${n(cx)} ${n(cy)} ${n(ex)} ${n(ey)}"/>` +
      (arrow ? head(ex, ey, ux, uy) : "") +
      (t !== undefined && t !== ""
        ? `<text x="${n(lx)}" y="${n(ly)}" dy=".35em" text-anchor="middle">${esc(t)}</text>`
        : "") +
      `</g>`
    );
  };

  /** A line with corners. pts is a list of [x, y], or text like "0,0 40,0 40,20". */
  const wire = ({ k, pts, arrow = false, tone, dash = false, cls = "" }) => {
    const corners = typeof pts === "string" ? pts.split(" ").map((p) => p.split(",").map(Number)) : pts;
    const [ax, ay] = corners.at(-2);
    const [bx, by] = corners.at(-1);
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / length;
    const uy = (by - ay) / length;
    const tip = arrow ? [bx - ux * 7, by - uy * 7] : [bx, by]; // stop short, under the arrowhead
    const path = [...corners.slice(0, -1), tip].map(([x, y]) => `${n(x)} ${n(y)}`).join("L");
    return (
      `<g${key(k)} class="edge ${cls}${tc(tone)}${dash ? " dash" : ""}"><path class="wire" d="M${path}"/>` +
      `${arrow ? head(bx, by, ux, uy) : ""}</g>`
    );
  };

  const text = ({ k, x, y, t, anchor = "start", cls = "", tone }) =>
    `<text${key(k)} class="${cls}${tc(tone)}" x="${n(x)}" y="${n(
      y
    )}" dy=".35em" text-anchor="${anchor}">${esc(t)}</text>`;

  /** An HTML table. A cell is a string or {t, tone}. */
  const table = ({ cols, rows, empty = "", cls = "" }) => {
    const td = (c) => {
      const o = c !== null && typeof c === "object" ? c : { t: c };
      return `<td class="${tc(o.tone).trim()}">${esc(o.t)}</td>`;
    };
    return (
      `<div class="scroll${rows.length > 12 ? " many" : ""}"><table class="${cls}"><thead><tr>${cols
        .map((c) => `<th scope="col">${esc(c)}</th>`)
        .join("")}</tr></thead><tbody>` +
      (rows.length
        ? rows
            .map(
              (r, i) =>
                `<tr${key(r.k ?? "r" + i)} class="${tc(r.tone).trim()}">${r.cells.map(td).join("")}</tr>`
            )
            .join("")
        : `<tr data-k="empty"><td class="empty" colspan="${cols.length}">${esc(
            empty || "Empty"
          )}</td></tr>`) +
      `</tbody></table></div>`
    );
  };

  /** Label and value pairs. A value is a string or {t, tone}. */
  const facts = (pairs) =>
    `<dl class="facts">${pairs
      .map(([label, v]) => {
        const o = v !== null && typeof v === "object" ? v : { t: v };
        return `<div data-k="${esc(label)}" class="${tc(o.tone).trim()}"><dt>${esc(label)}</dt><dd>${esc(
          o.t
        )}</dd></div>`;
      })
      .join("")}</dl>`;

  /** A list in a sentence. A long one keeps its start and its end. */
  const some = (list, most = 12, by = ", ") =>
    list.length <= most
      ? list.join(by)
      : [...list.slice(0, Math.max(1, most - 5)), "\u2026", ...list.slice(-2)].join(by);

  /** "A", "A and B" or "A, B and C". */
  const and = (list) => {
    const shown = list.length <= 6 ? list : [...list.slice(0, 4), `${list.length - 4} more`];
    return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
  };

  /** A row of boxed items, for queues, stacks and sets. A long row scrolls by itself. */
  const chips = (items, empty = "empty") =>
    `<div class="chips${items.length > 36 ? " many" : ""}">${
      items.length
        ? items
            .map((c, i) => {
              const o = typeof c === "object" ? c : { t: c };
              return `<span data-k="${esc(o.k ?? o.t + "-" + i)}" class="chip${tc(o.tone)}">${esc(
                o.t
              )}</span>`;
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

  /** A state machine. states: {id: {x, y, t, accept, tone, down}}, where down puts a loop underneath, edges: [{u, v, t, bend, tone}]. */
  const machine = ({ states, edges, start, r = 24, k = "" }) => {
    const S = states[start];
    let out = edge({ k: k + "start", x1: S.x - r - 34, y1: S.y, x2: S.x, y2: S.y, r2: r + 2, arrow: true });
    for (const { u, v, t, bend = 0, tone } of edges) {
      const a = states[u];
      const b = states[v];
      if (!a || !b) continue;
      const id = `${k}${u}>${v}`;
      if (u === v) {
        const s = a.down ? -1 : 1;
        const y = a.y - r * s;
        out +=
          `<g${key(id)} class="edge${tc(tone)}"><path class="wire" d="M${n(a.x - 12)} ${n(y + 3 * s)}C${n(
            a.x - 32
          )} ${n(y - 38 * s)} ${n(a.x + 32)} ${n(y - 38 * s)} ${n(a.x + 14)} ${n(y - 4 * s)}"/>` +
          `<path class="head" d="M${n(a.x + 11)} ${n(y + 4 * s)}L${n(a.x + 11)} ${n(y - 7 * s)}L${n(
            a.x + 20
          )} ${n(y - 3 * s)}Z"/></g>` +
          text({ k: id + "t", x: a.x, y: y - 40 * s, t, anchor: "middle", cls: "mono", tone });
        continue;
      }
      // The label goes on the outside of the curve.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const gap = r * 0.7 - 3 + Math.abs(bend) * 0.06;
      const off = bend / 2 + (bend > 0 ? gap : -gap);
      out += edge({ k: id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, r1: r, r2: r + 2, bend, arrow: true, tone });
      out += text({
        k: id + "t",
        x: (a.x + b.x) / 2 - (dy / len) * off,
        y: (a.y + b.y) / 2 + (dx / len) * off,
        t,
        anchor: "middle",
        cls: "mono",
        tone,
      });
    }
    for (const [id, q] of Object.entries(states))
      out += node({
        k: `${k}q${id}`,
        x: q.x,
        y: q.y,
        r,
        t: q.t ?? id,
        tone: q.tone,
        ring: q.accept,
        cls: q.isNext ? "next" : "",
      });
    return out;
  };

  return {
    esc,
    tone,
    some,
    and,
    svg,
    pic,
    panel,
    cell,
    node,
    edge,
    wire,
    text,
    table,
    facts,
    chips,
    layoutTree,
    machine,
  };
})();

/* Reads what people type. Each returns { value } or { error } in plain words. */
const Parse = {
  numbers(text, { name = "numbers", min = 1, max = 12, lo = 0, hi = 99 } = {}) {
    const parts = String(text ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    const odd = parts.find((p) => !/^-?\d+$/.test(p));
    if (odd !== undefined) return { error: `"${odd}" is not a whole number.` };
    const value = parts.map(Number);
    const far = value.find((v) => v < lo || v > hi);
    if (far !== undefined) return { error: `${far} is out of range. Use ${lo} to ${hi}.` };
    if (value.length > max) return { error: Parse.over(value.length, max, name) };
    if (value.length < min)
      return {
        error:
          min === max
            ? `Enter exactly ${min} ${name}.`
            : `Enter at least ${min === 1 ? `one of the ${name}` : `${min} ${name}`}.`,
      };
    return { value };
  },
  /** What to say when there are too many of something, or nothing if it is fine. */
  over: (count, limit, name) => (count > limit ? `That is ${count} ${name}. The limit is ${limit}.` : ""),
  whole(text, { name = "This", lo = 0, hi = 99 } = {}) {
    const t = String(text ?? "").trim();
    return /^-?\d+$/.test(t) && +t >= lo && +t <= hi
      ? { value: +t }
      : { error: `${name} must be a whole number from ${lo} to ${hi}.` };
  },
  /** For visualizations with examples only. */
  asIs: (raw) => ({ ok: true, input: raw }),
};

/* Collects steps. `snap` returns the current state; each say() stores a deep
   copy of it, so later changes can never leak into an earlier step. */
const Track = (snap) => {
  const steps = [];
  const say = (caption, extra = {}, codeLine) =>
    steps.push({ state: structuredClone({ ...snap(), ...extra }), caption, codeLine });
  return { steps, say };
};
