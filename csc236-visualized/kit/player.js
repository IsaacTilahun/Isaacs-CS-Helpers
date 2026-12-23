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
  const button = (label, hint, fn, cls) => h("button", { type: "button", title: hint, class: cls, on: { click: fn } }, label);

  const mount = (host, viz) => {
    let steps = [], i = 0, timer = null;

    const tabs = h("div", { class: "tabs", role: "group", "aria-label": "Examples" });
    const presetButtons = viz.presets.map((p) => {
      const b = h("button", { type: "button", "aria-pressed": "false", on: { click: () => usePreset(p) } }, p.label);
      tabs.append(b);
      return b;
    });

    const backBtn = button("Back", "Left arrow", () => { stop(); show(i - 1); });
    const nextBtn = button("Next", "Right arrow", () => { stop(); show(i + 1); }, "next");
    const playBtn = button("Play", "Space", () => toggle());
    const scrub = h("input", { type: "range", min: 0, max: 0, value: 0, "aria-label": "Step", on: { input: () => { stop(); show(+scrub.value); } } });
    const count = h("output", { class: "count" });
    const caption = h("p", { class: "caption", "aria-live": "polite" });
    const stage = h("div", { class: "stage" });
    const codeList = h("ol", { class: "code" });

    const fields = {}, rows = [];
    const error = h("p", { class: "form-error", role: "alert", hidden: true });
    const form = h("form", { class: "try", novalidate: true, on: { submit: (e) => { e.preventDefault(); runForm(); } } });
    for (const f of viz.fields || []) {
      const id = `${viz.id}-${f.name}`;
      const input =
        f.type === "select"
          ? h("select", { id, name: f.name }, ...f.options.map(([v, l]) => h("option", { value: v }, l)))
          : f.type === "lines"
            ? h("textarea", { id, name: f.name, rows: f.rows || 4, spellcheck: "false" })
            : h("input", { id, name: f.name, type: "text", inputmode: f.numeric ? "decimal" : undefined, autocomplete: "off", spellcheck: "false" });
      if (f.hint) input.setAttribute("aria-describedby", id + "-hint");
      fields[f.name] = input;
      const row = h("div", { class: "field" }, h("label", { for: id }, f.label), input, f.hint ? h("p", { class: "hint", id: id + "-hint" }, f.hint) : "");
      if (f.when) rows.push([row, f.when]);
      form.append(row);
    }
    // A field with `when: [name, value]` only shows while that choice is made.
    const showRows = () => rows.forEach(([row, [name, ...values]]) => (row.hidden = !values.includes(fields[name].value)));
    form.addEventListener("change", showRows);
    form.append(error, h("button", { type: "submit", class: "run" }, "Run"));

    host.replaceChildren(tabs, h("div", { class: "controls" }, backBtn, nextBtn, playBtn, scrub, count), caption, stage);
    // Everything that is not the diagram folds away, above the notes.
    const extras = document.querySelector(".extras");
    const fold = (label, body) => h("details", {}, h("summary", {}, label), body);
    if (viz.pseudocode) extras.prepend(fold(viz.codeTitle || "Code", codeList));
    if (viz.fields && viz.fields.length) extras.prepend(fold("Try your own", form));

    /* On a phone a wide diagram scrolls inside its panel. Keep whatever is
       active in sight. */
    const follow = () => {
      for (const box of stage.querySelectorAll(".scroll")) {
        if (box.scrollWidth <= box.clientWidth + 4) continue;
        const hot = box.querySelector(":is(.cell, .node):is(.t-active, .t-error)") || box.querySelector(".t-active");
        if (!hot) continue;
        const a = box.getBoundingClientRect(), b = hot.getBoundingClientRect();
        if (b.left >= a.left && b.right <= a.right) continue;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        box.scrollTo({ left: box.scrollLeft + (b.left + b.right - a.left - a.right) / 2, behavior: calm ? "auto" : "smooth" });
      }
    };

    const show = (to) => {
      const prev = steps[i];
      i = Math.max(0, Math.min(steps.length - 1, to));
      const s = steps[i];
      patch(stage, viz.view(s.state, prev && prev.state), true);
      caption.textContent = s.caption;
      scrub.value = i;
      scrub.setAttribute("aria-valuetext", `Step ${i + 1} of ${steps.length}`);
      count.textContent = `${i + 1} of ${steps.length}`;
      backBtn.disabled = i === 0;
      nextBtn.disabled = i === steps.length - 1;
      [...codeList.children].forEach((li, j) => {
        const on = j + 1 === s.codeLine;
        li.classList.toggle("on", on);
        if (on) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      follow();
      // Let the stage grow but never shrink mid-run, so the page does not jump.
      stage.style.minHeight = Math.max(parseFloat(stage.style.minHeight) || 0, stage.offsetHeight) + "px";
    };
    const load = (input) => {
      stop();
      steps = viz.generateSteps(input);
      const code = typeof viz.pseudocode === "function" ? viz.pseudocode(input) : viz.pseudocode || [];
      codeList.replaceChildren(...code.map((l) => h("li", {}, l || " ")));
      i = 0;
      scrub.max = steps.length - 1;
      stage.style.minHeight = "";
      stage.replaceChildren();
      show(0);
    };
    const usePreset = (p) => {
      presetButtons.forEach((b, j) => b.setAttribute("aria-pressed", String(viz.presets[j] === p)));
      for (const [name, v] of Object.entries(p.raw)) if (fields[name]) fields[name].value = v;
      showRows();
      fail("");
      const r = viz.parseInput(p.raw);
      if (!r.ok) throw new Error(`Preset "${p.label}" does not parse: ${r.error}`);
      load(r.input);
    };
    const fail = (msg) => {
      error.textContent = msg;
      error.hidden = !msg;
    };
    const runForm = () => {
      const raw = Object.fromEntries(Object.entries(fields).map(([k, el]) => [k, el.value]));
      const r = viz.parseInput(raw);
      if (!r.ok) return fail(r.error);
      fail("");
      presetButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      load(r.input);
    };

    // Long captions stay up longer.
    const schedule = () => {
      clearTimeout(timer);
      const ms = Math.max(1100, 600 + steps[i].caption.length * 26);
      timer = setTimeout(() => {
        show(i + 1);
        if (i >= steps.length - 1) stop();
        else schedule();
      }, ms);
    };
    const setPlay = (on) => (playBtn.textContent = on ? "Pause" : "Play");
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      setPlay(false);
    };
    const toggle = () => {
      if (timer) return stop();
      if (i >= steps.length - 1) show(0);
      setPlay(true);
      schedule();
    };

    /* Views can mark something as data-set="field=value". Clicking it changes
       that input and plays the result, so a diagram can be its own form. */
    const poke = (e) => {
      const el = e.target.closest("[data-set]");
      if (!el || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      e.stopPropagation();
      const [name, value] = el.dataset.set.split("=");
      const k = el.dataset.k;
      fields[name].value = value;
      showRows();
      runForm();
      stage.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
      if (steps.length > 1) toggle();
    };
    stage.addEventListener("click", poke);
    stage.addEventListener("keydown", poke);

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
      if (e.key === " " && !e.target.closest("button, a, summary")) toggle();
      else if (e.key === "ArrowRight") { stop(); show(i + 1); }
      else if (e.key === "ArrowLeft") { stop(); show(i - 1); }
      else return;
      e.preventDefault();
    });

    usePreset(viz.presets[0]);
    return { show, get steps() { return steps; }, get index() { return i; } };
  };

  return { mount };
})();

document.addEventListener("DOMContentLoaded", () => {
  for (const el of document.querySelectorAll("[data-viz]")) Player.mount(el, VISUALIZATIONS[el.dataset.viz]);
});
