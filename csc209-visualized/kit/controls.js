/*
 * The row of controls above a drawing, built from the topic's js/<topic>.live.js:
 *
 *   picks    [field name] or [{ field, label, names }]      radio buttons for a select field
 *   slides   [{ field, label, min, max, step }]             sliders (max can be a function of the input)
 *   types    [field name] or [{ field, label, size }]       text boxes that act while you type
 *   box      { label, value, size, next(raw, end) }         one text box that the buttons read
 *   buttons  [{ t, do }]                                    t is the text on the button
 *
 * Any of them can have when(raw), which says whether to show it, and then,
 * which says where the drawing carries on. See Player.change for both `do` and `then`.
 */
const Controls = (() => {
  const { make } = Dom;
  const asSpec = (entry) => (typeof entry === "string" ? { field: entry } : entry);

  /** Fields with when: [other field, ...values] only show while that choice is made. */
  const isShown = (raw, spec, field) => {
    if (spec.when) return spec.when(raw);
    return !field?.when || field.when.slice(1).includes(raw[field.when[0]]);
  };

  const group = (label, ...children) =>
    make("span", { class: "control" }, label ? make("span", {}, label) : null, ...children);

  const picker = (player, spec, field) => {
    const chosen = () => player.raw[field.name] ?? field.options[0][0];
    const radios = field.options.map(([value, label]) => {
      const choose = (raw) =>
        spec.fix ? spec.fix({ ...raw, [field.name]: value }) : { ...raw, [field.name]: value };
      const radio = make("input", {
        type: "radio",
        name: `pick-${field.name}`,
        value,
        onchange: () => player.change({ then: spec.then || "start", do: choose }),
      });
      return { value, radio, label: make("label", {}, radio, spec.names?.[value] || label) };
    });
    player.onInput(() => radios.forEach(({ value, radio }) => (radio.checked = value === chosen())));
    return make(
      "fieldset",
      { class: "control" },
      make("legend", {}, spec.label ?? field.label),
      ...radios.map((r) => r.label)
    );
  };

  const slider = (player, spec) => {
    const input = make("input", {
      type: "range",
      min: spec.min,
      step: spec.step || 1,
      "aria-label": spec.label,
    });
    const output = make("output");
    const read = (raw) => (spec.get ? spec.get(raw) : raw[spec.field] === "" ? spec.min : +raw[spec.field]);
    const write = (raw) =>
      spec.do
        ? spec.do(raw, +input.value)
        : { ...raw, [spec.field]: +input.value === spec.blank ? "" : input.value };
    let sliding = false; // one Undo takes back the whole slide
    input.addEventListener("input", () => {
      if (!sliding) player.remember();
      sliding = true;
      player.change({ then: spec.then || "end", do: write }, {}, { remembered: true });
    });
    input.addEventListener("change", () => (sliding = false));
    player.onInput((raw) => {
      input.max = typeof spec.max === "function" ? spec.max(raw) : spec.max;
      input.value = read(raw);
      output.textContent = spec.show ? spec.show(read(raw), raw) : read(raw);
    });
    return group(spec.label, input, output);
  };

  const textBox = (label, size, more) =>
    make("input", {
      type: "text",
      "aria-label": label,
      autocomplete: "off",
      spellcheck: "false",
      style: `width:${size}em`,
      ...more,
    });

  const typed = (player, topic, spec, field) => {
    const input = textBox(field.label, spec.size || 9);
    const wanted = (raw) => ({ ...raw, [field.name]: input.value });
    let typing = false; // one Undo takes back everything typed in one visit
    let complaint = null;
    const run = () => {
      if (!typing) player.remember();
      typing = true;
      player.change({ then: spec.then || "end", do: wanted }, {}, { remembered: true });
    };
    input.addEventListener("focus", () => (typing = false));
    input.addEventListener("input", () => {
      clearTimeout(complaint);
      // "5 +" is on its way to "5 + 4", so wait a moment before calling it a mistake.
      if (topic.parseInput(wanted(player.raw)).ok) run();
      else complaint = setTimeout(run, 1200);
    });
    player.onInput((raw) => {
      if (document.activeElement !== input) input.value = raw[field.name];
    });
    return group(spec.label || field.label, input);
  };

  const buttons = (player, live, box) => {
    const press = (button) => {
      const worked = player.change(button, { x: box ? box.value.trim() : "" });
      if (worked && live.box?.next) box.value = live.box.next(player.raw, player.steps.at(-1).state);
    };
    const all = live.buttons.map((button, i) => {
      // Enter in the text box presses the first button.
      const isDefault = box && i === 0;
      const element = make(
        "button",
        { type: isDefault ? "submit" : "button", onclick: isDefault ? undefined : () => press(button) },
        typeof button.t === "string" ? button.t : ""
      );
      player.onInput((raw) => {
        if (button.when) element.hidden = !button.when(raw);
        if (typeof button.t === "function") element.textContent = button.t(raw);
      });
      return element;
    });
    return { all, pressFirst: () => press(live.buttons[0]) };
  };

  const build = (player, topic) => {
    const live = topic.live || {};
    const form = make("form", { class: "controls", novalidate: true, "aria-label": "Controls" });
    const add = (element, spec, field) => {
      player.onInput((raw) => (element.hidden = !isShown(raw, spec, field)));
      form.append(element);
    };
    const fieldOf = (spec) => topic.fields.find((f) => f.name === spec.field);

    for (const spec of (live.picks || []).map(asSpec))
      add(picker(player, spec, fieldOf(spec)), spec, fieldOf(spec));
    for (const spec of live.slides || []) add(slider(player, spec), spec, fieldOf(spec));
    for (const spec of (live.types || []).map(asSpec))
      add(typed(player, topic, spec, fieldOf(spec)), spec, fieldOf(spec));

    let pressFirst = () => {};
    if (live.buttons) {
      const box =
        live.box && textBox(live.box.label, Math.max(4, live.box.size || 4), { value: live.box.value });
      const row = buttons(player, live, box);
      pressFirst = row.pressFirst;
      form.append(group(live.box?.label, box, ...row.all));
      if (box) player.onExample(() => (box.value = live.box.value));
    }
    const undo = make("button", { type: "button", class: "undo", onclick: player.undo }, "Undo");
    player.onInput(() => (undo.disabled = !player.canUndo()));
    form.append(undo);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      pressFirst();
    });
    return form;
  };

  /** Fields that the controls above already cover do not need a place in the form. */
  const covered = (live = {}) =>
    new Set(
      [...(live.picks || []), ...(live.types || []), ...(live.slides || [])].map((spec) => asSpec(spec).field)
    );

  /** The form behind "Type your own": everything the row of controls does not cover. */
  const ownInput = (player, topic) => {
    const skip = covered(topic.live);
    const fields = (topic.fields || []).filter((field) => !skip.has(field.name));
    if (!fields.length) return { form: null, toggle: null };

    const inputs = {};
    const rows = [];
    for (const field of fields) {
      const id = `field-${field.name}`;
      const common = { id, spellcheck: "false", "aria-describedby": field.hint ? `${id}-hint` : undefined };
      const input =
        field.type === "select"
          ? make("select", common, ...field.options.map(([value, label]) => make("option", { value }, label)))
          : field.type === "lines"
          ? make("textarea", { ...common, rows: field.rows || 4 })
          : make("input", { ...common, type: "text", autocomplete: "off" });
      inputs[field.name] = input;
      rows.push({
        field,
        element: make(
          "p",
          { hidden: !!field.when },
          make("label", { for: id }, field.label),
          input,
          field.hint ? make("small", { id: `${id}-hint` }, field.hint) : null
        ),
      });
    }
    const values = () =>
      Object.fromEntries(Object.entries(inputs).map(([name, input]) => [name, input.value]));
    const showRows = () =>
      rows.forEach(
        ({ field, element }) => (element.hidden = !isShown({ ...player.raw, ...values() }, {}, field))
      );
    const run = (event) => {
      event.preventDefault();
      player.change({ then: "start", do: (raw) => ({ ...raw, ...values(), open: "" }) });
    };
    const asksForOwn = () =>
      rows.some(({ field, element }) => field.when?.includes("own") && !element.hidden);
    player.onInput((raw) => {
      for (const [name, input] of Object.entries(inputs)) input.value = raw[name] ?? "";
      const hadOwn = asksForOwn();
      showRows();
      if (!hadOwn && asksForOwn()) open(true); // whoever picks "Your own" needs the place to type it
    });
    const form = make(
      "form",
      { class: "own", hidden: true, novalidate: true, onsubmit: run, onchange: showRows },
      ...rows.map((row) => row.element),
      make("button", {}, "Run")
    );
    const toggle = make("button", { type: "button", "aria-expanded": "false" }, "Type your own");
    const open = (isOpen) => {
      form.hidden = !isOpen;
      toggle.setAttribute("aria-expanded", String(isOpen));
    };
    toggle.addEventListener("click", () => open(form.hidden));
    return { form, toggle };
  };

  return { build, ownInput };
})();
