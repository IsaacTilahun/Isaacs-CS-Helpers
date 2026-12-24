/*
 * Clicking and dragging parts of a drawing. js/<topic>.live.js says what responds:
 *
 *   hits   [{ on: /key/, says, do }]    click a part, or press Enter on it
 *   drags  [{ on: /key/, says, do }]    drag a part, or move it with the arrow keys
 *   link   { on: /key/, do }            drag from one part to another
 *   area   { panel, do }                click an empty place
 *
 * `on` is matched against the k of what was drawn. only: "tr" limits a rule to
 * one kind of element, and when(raw, match, state) can switch it off.
 */
const Pointer = (() => {
  const attach = (stage, player, topic) => {
    const live = topic.live || {};

    /** The first rule that applies to this element. */
    const ruleFor = (rules, element) => {
      for (const rule of rules || []) {
        const match = element.dataset.k.match(rule.on);
        const applies =
          match &&
          (!rule.only || element.matches(rule.only)) &&
          (!rule.when || rule.when(player.raw, match, player.state));
        if (applies) return { rule, match, element };
      }
      return null;
    };
    /** The same, for whatever part of the drawing contains `target`. */
    const find = (rules, target) => {
      for (
        let el = target.closest?.("[data-k]");
        el && stage.contains(el);
        el = el.parentElement?.closest("[data-k]")
      ) {
        const found = ruleFor(rules, el);
        if (found) return found;
      }
      return null;
    };
    /** Where the pointer is, in the drawing's own units. */
    const place = (svg, { clientX, clientY }) => {
      const box = svg.getBoundingClientRect();
      const view = svg.viewBox.baseVal;
      return [
        ((clientX - box.left) / box.width) * view.width,
        ((clientY - box.top) / box.height) * view.height,
      ];
    };

    /** Give every part that responds a cursor, a place in the tab order and a name. */
    const markParts = () => {
      const kinds = [
        ["hit", live.hits],
        ["grab", live.drags],
        ["join", live.link && [live.link]],
      ];
      for (const element of stage.querySelectorAll("[data-k]"))
        for (const [name, rules] of kinds) {
          const found = ruleFor(rules, element);
          if (!found) continue;
          element.classList.add(name);
          if (name === "join") continue;
          element.setAttribute("tabindex", "0");
          element.setAttribute("role", "button");
          element.setAttribute(
            "aria-label",
            `${found.rule.says || live.tip}: ${
              element.textContent.trim() || found.match[1] || found.match[0]
            }`
          );
        }
      if (live.area) stage.querySelector(live.area.panel || "svg")?.classList.add("area");
    };

    /* ---- dragging */
    let drag = null;
    let justDragged = false;

    stage.addEventListener("pointerdown", (event) => {
      justDragged = false;
      if (event.button !== 0) return;
      const found = find(live.drags, event.target);
      const from = !found && live.link ? find([live.link], event.target) : null;
      if (!found && !from) return;
      const svg = (found || from).element.closest("svg");
      drag = {
        found,
        from,
        svg,
        at: [event.clientX, event.clientY],
        start: place(svg, event),
        moved: false,
        memory: {},
      };
      event.preventDefault();
      player.stop();
    });

    addEventListener("pointermove", (event) => {
      if (!drag) return;
      const far = Math.hypot(event.clientX - drag.at[0], event.clientY - drag.at[1]) >= 4;
      if (!drag.moved && !far) return;
      if (!drag.moved && drag.found) player.remember();
      drag.moved = true;
      stage.classList.add("dragging");
      const at = place(drag.svg, event);
      if (drag.from) {
        drag.svg.querySelector(".rubber")?.remove();
        drag.svg.insertAdjacentHTML(
          "beforeend",
          `<path class="rubber" d="M${drag.start.join(" ")}L${at.join(" ")}"/>`
        );
        return;
      }
      const { rule, match } = drag.found;
      player.change(
        { then: rule.then || "end", do: rule.do },
        { m: match, at, mem: drag.memory },
        { remembered: true }
      );
    });

    const drop = (event) => {
      if (!drag) return;
      const { found, from, svg, moved } = drag;
      drag = null;
      stage.classList.remove("dragging");
      svg.querySelector(".rubber")?.remove();
      if (!moved) return;
      justDragged = true;
      if (found) {
        if (found.rule.play) player.togglePlay();
        return;
      }
      const to = find([live.link], document.elementFromPoint(event.clientX, event.clientY) || stage);
      if (to && to.element.dataset.k !== from.element.dataset.k)
        player.change(live.link, { a: from.match, b: to.match });
    };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);

    /* ---- clicking, and the same from the keyboard */
    const press = (event) => {
      const found = find(live.hits, event.target);
      if (!found) return false;
      event.preventDefault();
      event.stopPropagation();
      const { rule, match } = found;
      if (rule.go) player.go(rule.go(player.steps, { m: match, i: player.index }));
      else player.change(rule, { m: match });
      return true;
    };
    const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const nudge = (event) => {
      const found = ARROWS[event.key] && find(live.drags, event.target);
      if (!found) return false;
      event.preventDefault();
      event.stopPropagation();
      const box = found.element.getBoundingClientRect();
      const by = found.rule.nudge || 20;
      const [dx, dy] = ARROWS[event.key];
      const [x, y] = place(found.element.closest("svg"), {
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      });
      player.change(
        { then: "end", do: found.rule.do },
        { m: found.match, at: [x + dx * by, y + dy * by], mem: {} }
      );
      return true;
    };

    stage.addEventListener("click", (event) => {
      if (justDragged) return void (justDragged = false);
      if (press(event)) return;
      const svg = live.area && event.target.closest("svg.area");
      if (svg) player.change({ then: "end", ...live.area }, { at: place(svg, event), m: [] });
    });
    stage.addEventListener("keydown", (event) => {
      if (!nudge(event) && (event.key === "Enter" || event.key === " ")) press(event);
    });

    return { markParts };
  };

  return { attach };
})();
