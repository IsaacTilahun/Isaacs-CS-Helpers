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
    First: "M2 2h2v12H2zM14 2v12L5 8z", Back: "M10.5 1.5l2 2L8 8l4.5 4.5-2 2L4 8z", Next: "M5.5 1.5l-2 2L8 8l-4.5 4.5 2 2L12 8z", Last: "M12 2h2v12h-2zM2 2v12l9-6z",
    Play: "M3 1v14l11-7z", Pause: "M3 2h4v12H3zM9 2h4v12H9z",
  };
  const setIcon = (b, name, hint) => {
    b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
    b.setAttribute("aria-label", name);
    b.title = `${name} (${hint})`;
    return b;
  };
  const button = (name, hint, fn, cls) => setIcon(h("button", { type: "button", class: cls, on: { click: fn } }), name, hint);

  const mount = (host, viz) => {
    let steps = [], i = 0, timer = null, until = Infinity;

    const tabs = h("div", { class: "tabs", role: "group", "aria-label": "Examples" });
    const presetButtons = viz.presets.map((p) => {
      const b = h("button", { type: "button", "aria-pressed": "false", on: { click: () => usePreset(p) } }, p.label);
      tabs.append(b);
      return b;
    });

    const go = (to) => { stop(); show(to); };
    const firstBtn = button("First", "Home", () => go(0));
    const backBtn = button("Back", "left arrow", () => go(i - 1));
    const nextBtn = button("Next", "right arrow", () => go(i + 1), "next");
    const lastBtn = button("Last", "End", () => go(steps.length - 1));
    const playBtn = button("Play", "space", () => toggle());
    let speed = 1;
    const speedBtn = h("button", { type: "button", class: "speed", title: "Playing speed", "aria-label": "Playing speed", on: { click: () => {
      speed = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[speed];
      speedBtn.textContent = `${speed}\u00d7`;
      if (timer) schedule();
    } } }, "1\u00d7");
    const scrub = h("input", { class: "scrub", type: "range", min: 0, max: 0, value: 0, "aria-label": "Step", on: { input: () => { stop(); show(+scrub.value); } } });
    const count = h("output", { class: "count" });
    const caption = h("p", { class: "caption", "aria-live": "polite" });
    const stage = h("div", { class: "stage" }), view = h("div", { class: "view" }, stage);
    const codeList = h("ol", { class: "code" });
    const trace = h("ol", { class: "trace" });

    const fields = {}, rows = [];
    const error = h("p", { class: "form-error", role: "alert", hidden: true });
    const form = h("form", { class: "try", novalidate: true, on: { submit: (e) => { e.preventDefault(); runForm(); } } });
    for (const f of viz.fields || []) {
      const id = `${viz.id}-${f.name}`;
      const input =
        f.type === "select"
          ? h("select", { id, name: f.name }, ...f.options.map(([v, l]) => h("option", { value: v }, l)))
          : f.type === "lines"
            ? h("textarea", { id, name: f.name, rows: Math.min(4, f.rows || 4), spellcheck: "false" })
            : h("input", { id, name: f.name, type: "text", inputmode: f.numeric ? "decimal" : undefined, autocomplete: "off", spellcheck: "false" });
      if (f.hint) input.setAttribute("aria-describedby", id + "-hint");
      fields[f.name] = input;
      const short = f.type === "select" ? f.options.every((o) => o[1].length < 16) : f.type !== "lines" && viz.presets.every((p) => String(p.raw[f.name] ?? "").length < 8) && (f.hint || "").length < 34;
      const row = h("div", { class: short ? "field" : "field wide" }, h("label", { for: id }, f.label), input, f.hint ? h("p", { class: "hint", id: id + "-hint" }, f.hint) : "");
      if (f.when) rows.push([row, f.when]);
      form.append(row);
    }
    // A field with `when: [name, value]` only shows while that choice is made.
    const showRows = () => rows.forEach(([row, [name, ...values]]) => (row.hidden = !values.includes(fields[name].value)));
    form.addEventListener("change", (e) => { showRows(); if (e.target.matches("select")) runForm(); });
    form.append(error, h("button", { type: "submit", class: "run" }, "Run"));

    let deck;
    // Drawing on the left with its caption and controls, everything about it on the right.
    const roomy = matchMedia("(min-width: 961px)").matches;
    const pane = (label, body, cls = "") => h("details", { class: "pane " + cls, open: roomy }, h("summary", {}, label), body);
    host.classList.add("bench");
    host.replaceChildren(
      h("div", { class: "main" }, tabs, view,
        deck = h("div", { class: "deck" }, caption, h("div", { class: "controls" }, playBtn, firstBtn, backBtn, nextBtn, lastBtn, speedBtn, scrub, count))),
      h("div", { class: "side-col" },
        viz.fields && viz.fields.length ? pane("Input", form) : null,
        viz.pseudocode ? pane(viz.codeTitle || "Code", codeList) : null,
        pane("Steps so far", trace, "log"))
    );

    /* On a phone a wide diagram scrolls inside its panel. Keep whatever is
       active in sight. */
    const follow = () => {
      for (const box of stage.querySelectorAll(".scroll")) {
        if (box.scrollWidth <= box.clientWidth + 4) continue;
        const hot = box.querySelector('[data-k="now"]') || box.querySelector(":is(.cell, .node):is(.t-active, .t-error)") || box.querySelector(".t-active");
        if (!hot) continue;
        const a = box.getBoundingClientRect(), b = hot.getBoundingClientRect();
        if (b.left >= a.left && b.right <= a.right) continue;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        box.scrollTo({ left: box.scrollLeft + (b.left + b.right - a.left - a.right) / 2, behavior: calm ? "auto" : "smooth" });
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

    const show = (to) => {
      const prev = steps[i];
      i = Math.max(0, Math.min(steps.length - 1, to));
      const s = steps[i];
      patch(stage, viz.view(s.state, prev && prev.state), stage.hasChildNodes());
      caption.innerHTML = Draw.rich(s.caption);
      scrub.value = i;
      scrub.style.setProperty("--p", i / Math.max(1, steps.length - 1));
      log();
      scrub.setAttribute("aria-valuetext", `Step ${i + 1} of ${steps.length}`);
      count.textContent = `${i + 1} / ${steps.length}`;
      firstBtn.disabled = backBtn.disabled = i === 0;
      lastBtn.disabled = nextBtn.disabled = i === steps.length - 1;
      [...codeList.children].forEach((li, j) => {
        const on = j + 1 === s.codeLine;
        li.classList.toggle("on", on);
        if (on) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      follow();
    };
    /* Lay out every step out of sight, then size the drawing so that the
       tallest one fits between the tabs and the controls. Nothing jumps while
       stepping, and nothing hides under the controls. */
    const fit = () => {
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
      const z = wide ? Math.max(0.65, Math.min(1.3, room / tall, across / (broad + 52))) : 1;
      view.style.setProperty("--z", z);
      view.style.minHeight = tall * z + "px";
    };
    let settle;
    addEventListener("resize", () => { clearTimeout(settle); settle = setTimeout(fit, 120); });
    document.fonts.ready.then(() => steps.length && fit());

    const load = (input) => {
      stop();
      steps = viz.generateSteps(input);
      const code = typeof viz.pseudocode === "function" ? viz.pseudocode(input) : viz.pseudocode || [];
      codeList.replaceChildren(...code.map((l) => h("li", {}, l || " ")));
      i = 0;
      trace.replaceChildren();
      scrub.max = steps.length - 1;
      scrub.style.setProperty("--n", Math.max(1, steps.length - 1));
      stage.replaceChildren();
      show(0);
      fit();
    };
    const usePreset = (p) => {
      presetButtons.forEach((b, j) => b.setAttribute("aria-pressed", String(viz.presets[j] === p)));
      for (const [name, v] of Object.entries(p.raw)) if (fields[name]) fields[name].value = v;
      showRows();
      fail("");
      const r = viz.parseInput(p.raw);
      if (!r.ok) throw new Error(`Preset "${p.label}" does not parse: ${r.error}`);
      const was = steps[i];
      load(r.input);
      if (was && viz.resume) show(viz.resume(was.state, steps));
    };
    const fail = (msg) => {
      error.textContent = msg;
      error.hidden = !msg;
      if (msg) form.closest("details").open = true;
    };
    const runForm = () => {
      const raw = Object.fromEntries(Object.entries(fields).map(([k, el]) => [k, el.value]));
      const r = viz.parseInput(raw);
      if (!r.ok) return fail(r.error);
      fail("");
      presetButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      load(r.input);
      return true;
    };

    // Long captions stay up longer.
    const schedule = () => {
      clearTimeout(timer);
      const ms = Math.max(1100, 600 + steps[i].caption.length * 26) / speed;
      timer = setTimeout(() => {
        show(i + 1);
        if (i >= Math.min(until, steps.length - 1)) stop();
        else schedule();
      }, ms);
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

    /* Views can mark something as data-set="field=value". Clicking it changes
       that input and plays the result, so a diagram can be its own form.
       data-add puts the value on the end of a list instead and plays only what
       is new. A visualization's resume(oldState, newSteps) picks where to carry
       on after a data-set, so switching one setting keeps your place. */
    const poke = (e) => {
      const el = e.target.closest("[data-set], [data-add]");
      if (!el || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      e.stopPropagation();
      const { set, add, k } = el.dataset, [name, value] = (set ?? add).split("=");
      const before = fields[name].value, was = steps[i], old = steps;
      fields[name].value = add === undefined ? value : `${before} ${value}`.trim();
      showRows();
      if (!runForm()) return void (fields[name].value = before);
      stage.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
      const from = viz.resume ? viz.resume(was.state, steps) : 0;
      if (add !== undefined) {
        let same = 0;
        while (same < old.length && same < steps.length && old[same].caption === steps[same].caption) same++;
        show(Math.max(0, same - 1));
        toggle();
        until = steps.length - 2; // leave the closing summary for later
      } else if (from > 0) show(from);
      else if (steps.length > 1) toggle();
    };
    stage.addEventListener("click", poke);
    stage.addEventListener("keydown", poke);

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
      if (e.key === " " && !e.target.closest("button, a, summary")) toggle();
      else if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(steps.length - 1);
      else return;
      e.preventDefault();
    });

    usePreset(viz.presets[0]);
    // If the column is too long for the window, start with the input folded.
    const col = host.querySelector(".side-col");
    if (roomy && viz.pseudocode && viz.fields?.length && col.scrollHeight > col.clientHeight + 2) form.closest("details").open = false;
    return { show, get steps() { return steps; }, get index() { return i; } };
  };

  return { mount };
})();

document.addEventListener("DOMContentLoaded", () => {
  for (const el of document.querySelectorAll("[data-viz]")) Player.mount(el, VISUALIZATIONS[el.dataset.viz]);
});
