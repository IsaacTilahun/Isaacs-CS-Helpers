/*
 * Runs one topic on its page. A topic turns an input into a list of steps
 * (generateSteps) and a step into a picture (view). The player keeps the input,
 * the steps, and which step is showing. It never changes a step: every change
 * makes a new input and runs the algorithm again.
 */
const Player = (() => {
  const { make, update } = Dom;
  const MOST_CHARACTERS = 20000; // topics have their own limits; this one stops a pasted flood
  const MOST_UNDOS = 60;

  const mount = (host, topic) => {
    const live = topic.live || {};
    let raw = {};
    let steps = [];
    let index = 0;
    const undoStack = [];
    const inputListeners = [];
    const exampleListeners = [];

    /* ---- the page */
    const examples = make(
      "select",
      {
        id: "example",
        onchange: () => {
          remember();
          useExample(topic.presets[examples.value]);
        },
      },
      ...topic.presets.map((preset, i) => make("option", { value: i }, preset.label)),
      make("option", { value: "own", hidden: true }, "Your own")
    );
    const back = make("button", { type: "button", onclick: () => go(index - 1) }, "Back");
    const next = make("button", { type: "button", onclick: () => go(index + 1) }, "Next");
    const play = make("button", { type: "button", class: "play", onclick: () => togglePlay() }, "Play");
    const slider = make("input", {
      type: "range",
      class: "scrub",
      min: 0,
      value: 0,
      "aria-label": "Step",
      oninput: () => go(+slider.value),
    });
    const count = make("output", { class: "count" });
    const caption = make("p", { class: "caption", "aria-live": "polite" });
    const error = make("p", { class: "error", role: "alert", hidden: true });
    const stage = make("div", { class: "stage" });
    const code = make("ol", { class: "code" });
    const log = make("ol", { class: "log" });
    const key = make(
      "ul",
      { class: "key" },
      ...Object.entries(topic.colours || {}).map(([tone, meaning]) =>
        make("li", { class: `t-${tone}` }, meaning)
      )
    );
    const guess = Guess.attach(topic, (verdict, why) => {
      if (verdict === null) return guess.show(steps, index);
      go(index + 1);
      caption.prepend(make("b", {}, verdict), why ? ` ${why} ` : " ");
      next.focus({ preventScroll: true });
    });
    const reading = make(
      "div",
      { class: "reading" },
      make("div", { class: "playback" }, back, next, play, count, slider),
      caption,
      guess.row,
      error
    );

    /* ---- moving through the steps */
    let timer = null;
    let pauseAt = Infinity;

    const show = (to) => {
      const previous = steps[index];
      const focused = document.activeElement?.closest?.(".stage [data-k]")?.dataset.k;
      index = Math.max(0, Math.min(steps.length - 1, to));
      const step = steps[index];
      update(stage, topic.view(step.state, previous?.state));
      pointer.markParts();
      if (focused && !stage.contains(document.activeElement))
        [...stage.querySelectorAll("[tabindex]")]
          .find((el) => el.dataset.k === focused)
          ?.focus({ preventScroll: true });

      caption.textContent = step.caption;
      guess.show(steps, index, !!timer);
      markAnswers();
      count.textContent = `Step ${index + 1} of ${steps.length}`;
      slider.value = index;
      slider.setAttribute("aria-valuetext", count.textContent);
      back.disabled = index === 0;
      next.disabled = index === steps.length - 1;
      [...code.children].forEach((line, i) => line.classList.toggle("on", i + 1 === step.codeLine));
      showLog();
      keepInSight();
    };

    /** Parts of the drawing that can be clicked to answer. */
    const markAnswers = () =>
      stage
        .querySelectorAll("[data-k]")
        .forEach((part) => part.classList.toggle("answer", !!guess.isPart?.(part.dataset.k)));

    const stop = () => {
      clearTimeout(timer);
      timer = null;
      pauseAt = Infinity;
      play.textContent = "Play";
    };
    /** Stop playing here, and ask about the next step. */
    const pause = () => {
      stop();
      show(index);
    };
    const go = (to) => {
      stop();
      show(to);
      scrollToActive();
    };
    const scheduleNext = () => {
      const readingTime = Math.max(1000, 500 + steps[index].caption.length * 24);
      timer = setTimeout(() => {
        show(index + 1);
        scrollToActive();
        if (index >= Math.min(pauseAt, steps.length - 1)) pause();
        else scheduleNext();
      }, readingTime);
    };
    const togglePlay = (until = Infinity) => {
      if (timer) return pause();
      if (index >= steps.length - 1) show(0);
      pauseAt = until;
      play.textContent = "Pause";
      scheduleNext();
    };

    /** The log stops at this step, so it never gives away the next one. */
    const showLog = () => {
      while (log.children.length > index + 1) log.lastChild.remove();
      while (log.children.length <= index) {
        const i = log.children.length;
        log.append(
          make("li", {}, make("button", { type: "button", onclick: () => go(i) }, steps[i].caption))
        );
      }
      [...log.children].forEach((line, i) => line.classList.toggle("on", i === index));
      log.scrollTop = log.scrollHeight;
    };

    /* ---- keeping the active part in sight */
    const ACTIVE = ":is(.cell, .node):is(.t-active, .t-error)";
    const activeIn = (box) =>
      box.querySelector('[data-k="now"]') ||
      box.querySelector(ACTIVE) ||
      box.querySelector(".t-active, .t-error");

    /** Wide drawings and long lists scroll inside their own box. */
    const keepInSight = () => {
      for (const box of stage.querySelectorAll(".scroll, .many")) {
        const part = activeIn(box);
        if (!part) continue;
        const outer = box.getBoundingClientRect();
        const inner = part.getBoundingClientRect();
        if (inner.left < outer.left || inner.right > outer.right)
          box.scrollLeft += (inner.left + inner.right - outer.left - outer.right) / 2;
        if (inner.top < outer.top || inner.bottom > outer.bottom)
          box.scrollTop += (inner.top + inner.bottom - outer.top - outer.bottom) / 2;
      }
    };
    /** A drawing taller than the window scrolls with the page. */
    const scrollToActive = () => {
      const top = reading.getBoundingClientRect().bottom;
      const room = innerHeight - top;
      const part = stage.offsetHeight > room && activeIn(stage);
      if (!part) return;
      const box = part.getBoundingClientRect();
      if (box.top < top || box.bottom > innerHeight) scrollBy(0, (box.top + box.bottom) / 2 - top - room / 2);
    };

    /* ---- the input */
    const complain = (message) => {
      error.textContent = message;
      error.hidden = !message;
    };
    const remember = () => {
      undoStack.push({ raw, index });
      if (undoStack.length > MOST_UNDOS) undoStack.shift();
    };
    const undo = () => {
      const last = undoStack.pop();
      if (!last) return;
      setInput(last.raw);
      load(topic.parseInput(raw).input);
      show(last.index);
    };
    const isExample = (preset) =>
      raw.open !== "yes" && Object.entries(preset.raw).every(([name, value]) => raw[name] === value);

    const setInput = (value) => {
      raw = value;
      const match = topic.presets.findIndex(isExample);
      examples.value = match < 0 ? "own" : match;
      complain("");
      inputListeners.forEach((listener) => listener(raw));
      Share.write(raw, match === 0);
    };
    const load = (input) => {
      stop();
      steps = topic.generateSteps(input);
      index = 0;
      slider.max = steps.length - 1;
      log.replaceChildren();
      const lines = typeof topic.pseudocode === "function" ? topic.pseudocode(input) : topic.pseudocode || [];
      code.replaceChildren(...lines.map((line) => make("li", {}, line || " ")));
    };
    const useExample = (preset) => {
      const shown = steps[index];
      setInput({ ...preset.raw });
      exampleListeners.forEach((listener) => listener());
      load(topic.parseInput(raw).input);
      show(shown && topic.resume ? topic.resume(shown.state, steps) : 0);
    };

    /**
     * Apply one change. rule.do(raw, context) returns the new input, or a
     * string to show as a message, or null to do nothing. The context has:
     *   s, i, steps    the state on screen, its index, and all steps. When more is
     *                  added while steps are still playing, s is the final state
     *   end            what to build on: the final state, or the first one while
     *                  nothing has happened yet
     *   playing        whether new steps were still being shown
     *   x              what is in the text box
     *   m, at, a, b    from Pointer: the matched key, the place, both ends of a link
     *
     * rule.then says where to carry on:
     *   "roll"   play a new run, from the first change (the default)
     *   "new"    the input grew at the end: play only what is new
     *   "start"  start again
     *   "end"    show the finished picture at once
     *   "stay"   show the same step of the new run
     *   "on"     the same step, then keep playing
     *   "first"  show the first step
     *
     * Returns whether anything changed.
     */
    const change = (rule, context = {}, { remembered = false } = {}) => {
      const oldSteps = steps;
      const shown = steps[index];
      const shownIndex = index;
      const wanted = rule.do(raw, {
        s: timer && rule.then === "new" ? steps.at(-1).state : shown.state,
        i: index,
        steps,
        end: (index ? steps.at(-1) : steps[0]).state,
        playing: !!timer,
        x: "",
        ...context,
      });
      if (!wanted) return false;
      if (typeof wanted === "string") {
        complain(wanted);
        return false;
      }
      const characters = Object.values(wanted).join("").length;
      const parsed =
        characters > MOST_CHARACTERS
          ? { error: Parse.over(characters, MOST_CHARACTERS, "characters") }
          : topic.parseInput(wanted);
      if (!parsed.ok) {
        complain(parsed.error);
        return false;
      }
      if (!remembered) remember();
      setInput(wanted);
      load(parsed.input);

      const last = steps.length - 1;
      const then = {
        start: () => show(topic.resume ? topic.resume(shown.state, steps) : 0),
        end: () => show(last),
        first: () => show(0),
        stay: () => show(shownIndex),
        on: () => {
          show(shownIndex);
          if (index < last) togglePlay();
        },
        roll: () => {
          show(Math.min(1, last));
          if (index < last) togglePlay();
        },
        new: () => {
          const lastMove = Math.max(0, last - (live.tail ?? 1)); // the closing summary can wait
          let from = Math.min(1, lastMove); // the opening may describe the input, which has just changed
          while (from < oldSteps.length && from < lastMove && oldSteps[from].caption === steps[from].caption)
            from++;
          show(from);
          if (from < lastMove) togglePlay(lastMove);
        },
      };
      then[rule.then || "roll"]();
      return true;
    };

    /* What the controls and the pointer may use. */
    const player = {
      get raw() {
        return raw;
      },
      get steps() {
        return steps;
      },
      get index() {
        return index;
      },
      get state() {
        return steps[index]?.state;
      },
      go,
      stop,
      togglePlay,
      change,
      remember,
      undo,
      canUndo: () => undoStack.length > 0,
      onInput: (listener) => inputListeners.push(listener),
      onExample: (listener) => exampleListeners.push(listener),
    };
    const pointer = Pointer.attach(stage, player, topic);
    stage.addEventListener(
      "click",
      (event) => {
        const part = event.target.closest(".answer");
        if (part && guess.answerPart(part.dataset.k)) event.stopImmediatePropagation();
      },
      true
    );

    const ownInput = Controls.ownInput(player, topic);
    const words = host.querySelector(".words"); // written into the page by tools/build.js
    host.classList.add("lesson");
    host.prepend(
      make("div", { class: "drawing" }, reading, stage, key),
      make(
        "div",
        { class: "beside" },
        make(
          "section",
          { class: "setup" },
          make("h2", {}, "Try it"),
          make(
            "span",
            { class: "control" },
            make("label", { for: "example" }, "Example"),
            examples,
            ownInput.toggle,
            Share.button()
          ),
          Controls.build(player, topic),
          ownInput.form,
          live.tip ? make("p", { class: "tip" }, live.tip) : null,
          guess.setting
        ),
        topic.pseudocode ? make("section", {}, make("h2", {}, topic.codeTitle || "Code"), code) : null,
        words,
        make("details", {}, make("summary", {}, "Steps so far"), log)
      )
    );

    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("input, select, textarea"))
        return;
      const keys = {
        ArrowRight: () => go(index + 1),
        ArrowLeft: () => go(index - 1),
        Home: () => go(0),
        End: () => go(steps.length - 1),
      };
      if (event.key === " " && !event.target.closest("button, a, summary, [role=button]"))
        keys[" "] = () => togglePlay();
      if (!keys[event.key]) return;
      event.preventDefault();
      keys[event.key]();
    });

    const shared = Share.read(); // before the first example replaces the address
    useExample(topic.presets[0]);
    if (shared && topic.parseInput({ ...raw, ...shared }).ok)
      change({ then: "first", do: () => ({ ...raw, ...shared }) }, {}, { remembered: true });
  };

  return { mount };
})();

document.addEventListener("DOMContentLoaded", () => {
  for (const host of document.querySelectorAll("[data-viz]"))
    Player.mount(host, VISUALIZATIONS[host.dataset.viz]);
});
