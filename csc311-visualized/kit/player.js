/*
 * The shared player. It owns which step is showing and nothing else: steps come
 * from a visualization's generateSteps, pictures from its view.
 */
const Player = (() => {

  /* Update `host` to match `html`, keeping elements that share a key so CSS
     transitions run only on what is different. */
  const patch = (host, html, animate) => {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    sync(host, tpl.content, animate);
  };
  const keyOf = (nd) => (nd.nodeType === 1 ? nd.getAttribute("data-k") : null);
  const sync = (a, b, animate) => {
    const keyed = new Map();
    for (const c of a.children) if (keyOf(c) !== null) keyed.set(keyOf(c), c);
    let cursor = a.firstChild;
    for (const want of [...b.childNodes]) {
      const k = keyOf(want);
      let have = null;
      if (k !== null) have = keyed.get(k) || null;
      else if (cursor && keyOf(cursor) === null && cursor.nodeName === want.nodeName) have = cursor;
      if (have && have.nodeName !== want.nodeName) have = null;
      if (!have) {
        const fresh = document.importNode(want, true);
        if (animate && fresh.nodeType === 1 && k !== null) fresh.classList.add("enter");
        a.insertBefore(fresh, cursor);
        continue;
      }
      if (have === cursor) cursor = cursor.nextSibling;
      else a.insertBefore(have, cursor);
      if (have.nodeType !== 1) {
        if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue;
        continue;
      }
      for (const at of [...have.attributes]) if (!want.hasAttribute(at.name)) have.removeAttribute(at.name);
      for (const at of want.attributes) if (have.getAttribute(at.name) !== at.value) have.setAttribute(at.name, at.value);
      sync(have, want, animate);
    }
    while (cursor) {
      const next = cursor.nextSibling;
      cursor.remove();
      cursor = next;
    }
  };

  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "on") for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (v !== undefined && v !== false) el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.filter((x) => x !== null));
    return el;
  };
  const ICONS = {
    Back: "M10.5 1.5l2 2L8 8l4.5 4.5-2 2L4 8z", Next: "M5.5 1.5l-2 2L8 8l-4.5 4.5 2 2L12 8z",
    Play: "M3 1v14l11-7z", Pause: "M3 2h4v12H3zM9 2h4v12H9z",
  };
  const setIcon = (b, name, hint) => {
    b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
    b.setAttribute("aria-label", name);
    b.title = `${name} (${hint})`;
    return b;
  };
  const button = (name, hint, fn, cls) => setIcon(h("button", { type: "button", class: cls, on: { click: fn } }), name, hint);

  /*
   * A topic can be operated directly. Its js/<topic>.live.js says how:
   *
   *   box      a text box whose value the buttons use: { label, value, next(raw, end) }
   *   buttons  [{ t, do }]
   *   picks    names of select fields, shown as a row of choices
   *   slides   [{ field, label, min, max, step }]
   *   types    names of text fields that update the drawing while you type
   *   hits     [{ on: /key/, do }]       click a part of the drawing
   *   drags    [{ on: /key/, do }]       drag a part of the drawing
   *   link     { on: /key/, do }         drag from one part to another
   *   area     { panel, do }             click an empty place
   *   tip      one short line saying what the drawing itself responds to
   *
   * Every `do(raw, ctx)` returns the new input. A string is shown as a message
   * instead, and nothing changes. ctx has: s (the state on screen), end (the
   * final state), steps, i, x (the box), m (the matched key), at ([x, y] in
   * the drawing), a and b (the two keys of a link).
   *
   * `then` says where to carry on:
   *   "roll"   a new run that starts from what is on screen (buttons, hits)
   *   "new"    the input grew at the end: play only what is new
   *   "end"    show the finished picture at once (sliders, typing, dragging)
   *   "start"  play from the beginning (choices)
   *   "stay"   the same step of the new run
   *   "on"     the same step, then keep playing
   *   "first"  the first step, without playing
   */
  const mount = (host, viz) => {
    const live = viz.live || {};
    let steps = [], i = 0, timer = null, until = Infinity, raw = {}, past = [];
    const go = (to) => { stop(); show(to); };
    const fieldOf = (name) => viz.fields.find((f) => f.name === name);

    /* ---- examples, playback, caption */
    const tabs = h("div", { class: "tabs", role: "group", "aria-label": "Examples" });
    const presetButtons = viz.presets.map((p) => {
      const b = h("button", { type: "button", "aria-pressed": "false", on: { click: () => { remember(); usePreset(p); } } }, p.label);
      tabs.append(b);
      return b;
    });
    const backBtn = button("Back", "left arrow", () => go(i - 1));
    const playBtn = button("Play", "space", () => toggle());
    const nextBtn = button("Next", "right arrow", () => go(i + 1), "next");
    const scrub = h("input", { class: "scrub", type: "range", min: 0, max: 0, value: 0, "aria-label": "Step", on: { input: () => { stop(); show(+scrub.value); } } });
    const count = h("output", { class: "count" });
    const caption = h("p", { class: "caption", "aria-live": "polite" });
    const stage = h("div", { class: "stage" }), view = h("div", { class: "view" }, stage);
    const codeList = h("ol", { class: "code" });
    const trace = h("ol", { class: "trace" });

    /* ---- the live strip */
    const synced = []; // run after every change of input
    const strip = h("form", { class: "live", novalidate: true, "aria-label": "Controls", on: { submit: (e) => { e.preventDefault(); press((live.buttons || [])[0]); } } });
    const part = (label, ...kids) => { const el = h("div", { class: "part" }, label ? h("span", { class: "name" }, label) : null, ...kids); strip.append(el); return el; };
    const whenOn = (el, f, spec = {}) => (f?.when || spec.when) && synced.push(() => (el.hidden = !(spec.when ? spec.when(raw) : f.when.slice(1).includes(raw[f.when[0]]))));
    const box = live.box && h("input", { type: "text", class: "box", "aria-label": live.box.label, autocomplete: "off", spellcheck: "false", value: live.box.value, style: `width:${Math.max(4, live.box.size || 4)}em` });
    const press = (b) => b && act(b, {}) && box && live.box.next && (box.value = live.box.next(raw, steps.at(-1).state));
    for (const p of live.picks || []) {
      const spec = typeof p === "string" ? { field: p } : p, f = fieldOf(spec.field);
      const btns = f.options.map(([v, l]) => h("button", { type: "button", on: { click: () => (raw[f.name] ?? f.options[0][0]) !== v && act({ then: spec.then || "start", do: (r) => (spec.fix || ((q) => q))({ ...r, [f.name]: v }) }, {}) } }, spec.names?.[v] || l));
      whenOn(part(spec.label ?? f.label, h("div", { class: "seg", role: "group", "aria-label": f.label }, ...btns)), f, spec);
      synced.push(() => btns.forEach((b, j) => b.setAttribute("aria-pressed", String(f.options[j][0] === (raw[f.name] ?? f.options[0][0])))));
    }
    for (const d of live.slides || []) {
      const f = fieldOf(d.field), out = h("output");
      const el = h("input", { type: "range", min: d.min, max: d.max, step: d.step || 1, "aria-label": d.label });
      const read = () => (d.get ? d.get(raw) : raw[d.field] === "" ? d.min : +raw[d.field]), fmt = d.show || String;
      const set = (r) => (d.do ? d.do(r, +el.value) : { ...r, [d.field]: d.blank !== undefined && +el.value === d.blank ? "" : el.value });
      let held = false;
      el.addEventListener("input", () => { if (!held) remember(); held = true; act({ then: d.then || "end", do: set }, {}, true); });
      el.addEventListener("change", () => { held = false; });
      whenOn(part(d.label, el, out), f, d);
      synced.push(() => { el.value = read(); out.textContent = fmt(read(), raw); });
    }
    for (const t of live.types || []) {
      const spec = typeof t === "string" ? { field: t } : t, f = fieldOf(spec.field);
      const el = h("input", { type: "text", class: "box", "aria-label": f.label, autocomplete: "off", spellcheck: "false", style: `width:${spec.size || 9}em` });
      let held = false; // one Undo takes back everything typed in one visit
      el.addEventListener("focus", () => { held = false; });
      el.addEventListener("input", () => { if (!held) remember(); held = true; act({ then: spec.then || "end", do: (r) => ({ ...r, [f.name]: el.value }) }, {}, true, true); });
      whenOn(part(spec.label || f.label, el), f, spec);
      synced.push(() => { if (document.activeElement !== el) el.value = raw[f.name]; });
    }
    if (live.buttons) {
      const btns = live.buttons.map((b, j) => h("button", { type: box && j === 0 ? "submit" : "button", on: box && j === 0 ? {} : { click: () => press(b) } }, typeof b.t === "string" ? b.t : ""));
      live.buttons.forEach((b, j) => synced.push(() => {
        if (b.when) btns[j].hidden = !b.when(raw);
        if (typeof b.t === "function") btns[j].textContent = b.t(raw);
      }));
      part(box && live.box.label, box || null, ...btns);
    }
    const undoBtn = h("button", { type: "button", class: "undo", disabled: true, on: { click: () => {
      const was = past.pop();
      stop();
      setRaw(was.raw);
      load(viz.parseInput(raw).input);
      show(was.i);
      markParts();
    } } }, "Undo");
    strip.append(undoBtn);
    const error = h("p", { class: "form-error", role: "alert", hidden: true });
    const tip = live.tip ? h("p", { class: "tip" }, live.tip) : null;

    /* ---- typing an input of your own, for whatever the strip does not cover */
    const covered = new Set([...(live.picks || []), ...(live.types || [])].map((x) => x.field || x).concat((live.slides || []).map((d) => d.field)));
    const fields = {}, rows = [];
    const form = h("form", { class: "try", novalidate: true, on: { submit: (e) => { e.preventDefault(); act({ then: "start", do: (r) => ({ ...r, ...Object.fromEntries(Object.entries(fields).map(([k, el]) => [k, el.value])), open: "" }) }, {}); } } });
    for (const f of (viz.fields || []).filter((x) => !covered.has(x.name))) {
      const id = `${viz.id}-${f.name}`;
      const input = f.type === "select" ? h("select", { id, name: f.name }, ...f.options.map(([v, l]) => h("option", { value: v }, l)))
        : f.type === "lines" ? h("textarea", { id, name: f.name, rows: f.rows || 4, spellcheck: "false" })
        : h("input", { id, name: f.name, type: "text", autocomplete: "off", spellcheck: "false" });
      if (f.hint) input.setAttribute("aria-describedby", id + "-hint");
      fields[f.name] = input;
      const row = h("div", { class: "field" }, h("label", { for: id }, f.label), input, f.hint ? h("p", { class: "hint", id: id + "-hint" }, f.hint) : "");
      if (f.when) rows.push([row, f.when]);
      form.append(row);
    }
    // A field with `when: [name, value]` only shows while that choice is made.
    const showRows = () => rows.forEach(([row, [name, ...values]]) => (row.hidden = !values.includes(fields[name]?.value ?? raw[name])));
    form.addEventListener("change", showRows);
    form.append(h("button", { type: "submit", class: "run" }, "Run"));

    /* ---- layout: the drawing and what drives it on the left, reference on the right */
    let deck;
    const roomy = matchMedia("(min-width: 961px)").matches;
    const pane = (label, body, open, cls = "") => h("details", { class: "pane " + cls, open }, h("summary", {}, label), body);
    host.classList.add("bench");
    host.replaceChildren(
      h("div", { class: "main" }, strip, error, view,
        deck = h("div", { class: "deck" }, tip, caption, h("div", { class: "controls" }, playBtn, backBtn, nextBtn, scrub, count))),
      h("div", { class: "side-col" },
        pane("Examples", tabs, true),
        viz.pseudocode ? pane(viz.codeTitle || "Code", codeList, roomy) : null,
        Object.keys(fields).length ? pane("Type your own", form, false) : null,
        pane("Steps so far", trace, false, "log"))
    );

    /* On a phone a wide diagram scrolls inside its panel. Keep whatever is
       active in sight. */
    const follow = () => {
      for (const b of stage.querySelectorAll(".scroll")) {
        if (b.scrollWidth <= b.clientWidth + 4) continue;
        const hot = b.querySelector('[data-k="now"]') || b.querySelector(":is(.cell, .node):is(.t-active, .t-error)") || b.querySelector(".t-active");
        if (!hot) continue;
        const p = b.getBoundingClientRect(), q = hot.getBoundingClientRect();
        if (q.left >= p.left && q.right <= p.right) continue;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        b.scrollTo({ left: b.scrollLeft + (q.left + q.right - p.left - p.right) / 2, behavior: calm ? "auto" : "smooth" });
      }
    };

    /* The log holds the steps up to this one, so it never gives away the next. */
    const log = () => {
      while (trace.children.length > i + 1) trace.lastChild.remove();
      while (trace.children.length <= i) {
        const at = trace.children.length, b = h("button", { type: "button", on: { click: () => go(at) } });
        b.innerHTML = `<i>${at + 1}</i><span>${Draw.rich(steps[at].caption)}</span>`;
        trace.append(h("li", {}, b));
      }
      [...trace.children].forEach((li, j) => (j === i ? li.firstChild.setAttribute("aria-current", "step") : li.firstChild.removeAttribute("aria-current")));
      trace.scrollTop = trace.scrollHeight;
    };

    /* Mark the parts of the drawing that respond, so they look and focus like it. */
    const ruleFor = (list, el) => {
      for (const r of list || []) {
        const m = el.dataset.k.match(r.on);
        if (m && (!r.only || el.matches(r.only)) && (!r.when || r.when(raw, m, steps[i]?.state))) return { r, m };
      }
    };
    const markParts = () => {
      const kinds = [["hit", live.hits], ["grab", live.drags], ["join", live.link && [live.link]]];
      if (!steps.length) return;
      for (const el of stage.querySelectorAll("[data-k]")) for (const [cls, list] of kinds) {
        const got = ruleFor(list, el);
        if (!got) continue;
        el.classList.add(cls);
        if (cls === "join") continue;
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.setAttribute("aria-label", `${got.r.says || live.tip}: ${el.textContent.trim() || got.m[1] || got.m[0]}`);
      }
      if (live.area) stage.querySelector(live.area.panel || "svg")?.classList.add("area");
    };

    const show = (to) => {
      const prev = steps[i];
      i = Math.max(0, Math.min(steps.length - 1, to));
      const s = steps[i], held = document.activeElement?.closest?.(".stage [data-k]")?.dataset.k;
      patch(stage, viz.view(s.state, prev && prev.state), stage.hasChildNodes());
      markParts();
      if (held && !stage.contains(document.activeElement)) [...stage.querySelectorAll("[tabindex]")].find((el) => el.dataset.k === held)?.focus({ preventScroll: true });
      caption.innerHTML = Draw.rich(s.caption);
      scrub.value = i;
      scrub.style.setProperty("--p", i / Math.max(1, steps.length - 1));
      log();
      scrub.setAttribute("aria-valuetext", `Step ${i + 1} of ${steps.length}`);
      count.textContent = `${i + 1} / ${steps.length}`;
      backBtn.disabled = i === 0;
      nextBtn.disabled = i === steps.length - 1;
      [...codeList.children].forEach((li, j) => {
        const on = j + 1 === s.codeLine;
        li.classList.toggle("on", on);
        if (on) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      follow();
    };

    /* Lay out every step out of sight, then size the drawing so that the
       tallest one fits between the strip and the caption. Nothing jumps while
       stepping, and nothing hides under the controls. */
    let z = 1;
    const fit = (gentle = false) => {
      const wide = matchMedia("(min-width: 961px)").matches, top = (el) => el.getBoundingClientRect().top + scrollY;
      const probe = h("div", { class: "stage probe" });
      host.style.minHeight = wide ? Math.max(480, innerHeight - top(host)) + "px" : "";
      view.after(probe);
      const across = view.clientWidth;
      probe.style.width = across + "px";
      let tall = 0, broad = 1;
      steps.forEach((s, j) => {
        probe.innerHTML = viz.view(s.state, j ? steps[j - 1].state : undefined);
        tall = Math.max(tall, probe.offsetHeight);
        const r = [...probe.querySelectorAll(".panel")].map((p) => p.getBoundingClientRect());
        broad = Math.max(broad, Math.max(...r.map((x) => x.right)) - Math.min(...r.map((x) => x.left)));
      });
      probe.remove();
      const room = innerHeight - top(view) - deck.offsetHeight;
      const best = wide ? Math.max(0.65, Math.min(1.3, room / tall, across / (broad + 52))) : 1;
      // After a small change keep the scale if everything still fits, so the drawing holds still.
      z = gentle && z <= best && z > best * 0.75 ? z : best;
      view.style.setProperty("--z", z);
      view.style.minHeight = tall * z + "px";
    };
    let settle;
    addEventListener("resize", () => { clearTimeout(settle); settle = setTimeout(fit, 120); });
    document.fonts.ready.then(() => steps.length && fit());

    const load = (input, gentle) => {
      stop();
      steps = viz.generateSteps(input);
      const code = typeof viz.pseudocode === "function" ? viz.pseudocode(input) : viz.pseudocode || [];
      codeList.replaceChildren(...code.map((l) => h("li", {}, l || " ")));
      i = 0;
      trace.replaceChildren();
      scrub.max = steps.length - 1;
      scrub.style.setProperty("--n", Math.max(1, steps.length - 1));
      if (gentle !== "drag") fit(gentle);
    };
    const setRaw = (next) => {
      raw = next;
      for (const [name, el] of Object.entries(fields)) el.value = raw[name] ?? "";
      showRows();
      synced.forEach((f) => f());
      presetButtons.forEach((b, j) => b.setAttribute("aria-pressed", String(raw.open !== "yes" && Object.entries(viz.presets[j].raw).every(([k, v]) => raw[k] === v))));
      undoBtn.disabled = !past.length;
      fail("");
    };
    const remember = () => { past.push({ raw, i }); if (past.length > 60) past.shift(); undoBtn.disabled = false; };
    const usePreset = (p) => {
      const r = viz.parseInput(p.raw);
      if (!r.ok) throw new Error(`Preset "${p.label}" does not parse: ${r.error}`);
      const was = steps[i];
      setRaw({ ...p.raw });
      if (live.box) box.value = live.box.value;
      load(r.input);
      show(was && viz.resume ? viz.resume(was.state, steps) : 0);
    };
    const fail = (msg) => {
      error.textContent = msg;
      error.hidden = !msg;
    };

    /* Apply one live change. Returns false, and changes nothing, if it does not work. */
    const act = (rule, ctx, quiet, typing) => {
      const old = steps, was = steps[i];
      const next = rule.do(raw, { s: was.state, end: steps.at(-1).state, steps, i, x: box ? box.value.trim() : "", ...ctx });
      if (typeof next === "string") { fail(next); return false; }
      if (!next) return false;
      const r = viz.parseInput(next);
      if (!r.ok) { if (typing) raw = { ...raw }; fail(r.error); return false; }
      if (!quiet) remember();
      setRaw(next);
      const then = rule.then || "roll", calm = ["end", "stay", "first"].includes(then);
      load(r.input, quiet === "drag" ? "drag" : then !== "start");
      const last = steps.length - 1;
      if (viz.resume && then === "start") show(viz.resume(was.state, steps));
      else if (calm) show(then === "end" ? last : then === "first" ? 0 : old.indexOf(was));
      else if (then === "on") {
        show(old.indexOf(was));
        if (i < last) toggle();
      }
      else {
        let from = then === "roll" ? Math.min(1, last) : 0;
        if (then === "new") {
          while (from < old.length && from <= last && old[from].caption === steps[from].caption) from++;
          until = Math.max(0, last - (live.tail ?? 1)); // leave the closing summary for later
          from = Math.min(from, until);
        }
        const stopAt = until;
        show(from);
        if (from < Math.min(stopAt, last)) { toggle(); until = stopAt; }
      }
      return true;
    };

    // Long captions stay up longer.
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        show(i + 1);
        if (i >= Math.min(until, steps.length - 1)) stop();
        else schedule();
      }, Math.max(1000, 500 + steps[i].caption.length * 24));
    };
    const setPlay = (on) => setIcon(playBtn, on ? "Pause" : "Play", "space");
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      until = Infinity;
      setPlay(false);
    };
    const toggle = () => {
      if (timer) return stop();
      if (i >= steps.length - 1) show(0);
      setPlay(true);
      schedule();
    };

    /* ---- the drawing as an input */
    const place = (svg, e) => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [((e.clientX - r.left) / r.width) * v.width, ((e.clientY - r.top) / r.height) * v.height];
    };
    const find = (list, target) => {
      for (let el = target.closest?.("[data-k]"); el && stage.contains(el); el = el.parentElement?.closest("[data-k]")) {
        const got = ruleFor(list, el);
        if (got) return { el, ...got };
      }
    };
    let drag = null, skip = false;
    stage.addEventListener("pointerdown", (e) => {
      skip = false;
      if (e.button) return;
      const g = find(live.drags, e.target);
      if (g) drag = { ...g, svg: g.el.closest("svg"), k: g.el.dataset.k, from: [e.clientX, e.clientY], moved: false, mem: {} };
      else if (live.link) {
        const a = find([live.link], e.target);
        if (a) drag = { link: a, svg: a.el.closest("svg"), from: [e.clientX, e.clientY], start: place(a.el.closest("svg"), e), moved: false };
      }
      if (drag) { e.preventDefault(); stop(); }
    });
    addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.from[0], e.clientY - drag.from[1]) < 4) return;
      if (!drag.moved && !drag.link) remember();
      drag.moved = true;
      stage.classList.add("moving");
      const at = place(drag.svg, e);
      if (drag.link) {
        drag.svg.querySelector(".rubber")?.remove();
        drag.svg.insertAdjacentHTML("beforeend", `<path class="rubber" d="M${drag.start.join(" ")}L${at.join(" ")}"/>`);
      } else act({ then: drag.r.then || "end", do: drag.r.do }, { m: drag.m, at, mem: drag.mem }, "drag");
    });
    const drop = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      stage.classList.remove("moving");
      d.svg.querySelector(".rubber")?.remove();
      if (!d.moved) return;
      skip = true;
      if (!d.link) {
        fit(true);
        return void (d.r.play && toggle());
      }
      const b = find([live.link], document.elementFromPoint(e.clientX, e.clientY) || stage);
      if (b && b.el.dataset.k !== d.link.el.dataset.k) act(live.link, { a: d.link.m, b: b.m });
    };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);

    const poke = (e) => {
      if (skip) { skip = false; return; }
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      const g = find(live.hits, e.target);
      if (g) {
        e.preventDefault();
        e.stopPropagation();
        if (g.r.go) return go(g.r.go(steps, { m: g.m, i }));
        act(g.r, { m: g.m });
      } else if (live.area && e.type === "click") {
        const svg = e.target.closest("svg.area");
        if (svg) act({ then: "end", ...live.area }, { at: place(svg, e), m: [] });
      }
    };
    stage.addEventListener("click", poke);
    stage.addEventListener("keydown", (e) => {
      const g = e.key.startsWith("Arrow") && find(live.drags, e.target);
      if (!g) return poke(e);
      // Draggable things also move with the arrow keys.
      e.preventDefault();
      e.stopPropagation();
      const svg = g.el.closest("svg"), r = g.el.getBoundingClientRect(), by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      const [x, y] = place(svg, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }), far = g.r.nudge || 20;
      act({ then: "end", do: g.r.do }, { m: g.m, at: [x + by[0] * far, y + by[1] * far], mem: {} });
    });

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
      if (e.key === " " && !e.target.closest("button, a, summary, [role=button]")) toggle();
      else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(steps.length - 1);
      else return;
      e.preventDefault();
    });

    usePreset(viz.presets[0]);
  };

  return { mount };
})();

document.addEventListener("DOMContentLoaded", () => {
  for (const el of document.querySelectorAll("[data-viz]")) Player.mount(el, VISUALIZATIONS[el.dataset.viz]);
});
