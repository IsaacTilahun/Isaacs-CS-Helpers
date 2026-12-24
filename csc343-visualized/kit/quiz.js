/*
 * The quiz on quiz.html. tools/build.js writes the questions into the page from
 * the course's questions.js, where the first option is always the right one.
 *
 * Three screens replace each other: start, then one question at a time, then the
 * result. quiz.html?topic=heap starts with the questions about one topic.
 */
const Quiz = (() => {
  const { make } = Dom;
  const LENGTH = 10;
  const LONGEST = 3600; // seconds that count
  const ROWS = 10;

  /* ---- rules, which the tests check on their own */
  const shuffle = (list, random = Math.random) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  /** Up to 10 questions in random order, about one topic or about all of them. */
  const pick = (questions, topic, random) =>
    shuffle(
      questions.filter((q) => !topic || q.topic === topic),
      random
    )
      .slice(0, LENGTH)
      .map((q) => ({ ...q, right: q.options[0], options: shuffle(q.options, random) }));

  /** One number to sort scores by: more right answers first, then less time. */
  const rank = ({ right, seconds }) => right * 10000 + LONGEST - seconds;

  const duration = (seconds) =>
    seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;

  /** Shows `code` between backticks as code. */
  const rich = (text) => text.split("`").map((part, i) => (i % 2 ? make("code", {}, part) : part));

  /* ---- the best result on this device */
  const Best = {
    key: () => `quiz ${location.pathname}`,
    read() {
      try {
        return JSON.parse(localStorage.getItem(this.key()));
      } catch {
        return null;
      }
    },
    keep(score) {
      const old = this.read();
      if (old && rank(old) >= rank(score)) return;
      try {
        localStorage.setItem(this.key(), JSON.stringify(score));
      } catch {
        /* the quiz works without it */
      }
    },
  };

  const mount = (host, { course, topics, questions }) => {
    const titleOf = Object.fromEntries(topics);
    const board = `boards/${course}/scores`;
    let onKey = () => {};
    document.addEventListener("keydown", (event) => {
      if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest("input, select"))
        onKey(event.key);
    });
    const button = (text, onclick, more) => make("button", { type: "button", onclick, ...more }, text);
    const show = (...parts) => host.replaceChildren(...parts.flat().filter(Boolean));

    /** The shared list of scores. `mine` marks the row that was just added. */
    const scoreList = (mine) => {
      if (!Store.isOn()) return null;
      const body = make("div", {}, "Loading...");
      const row = (score, i) =>
        make(
          "tr",
          { class: mine && rank(mine) === rank(score) && mine.name === score.name ? "mine" : "" },
          ...[i + 1, score.name, `${score.right} of ${LENGTH}`, duration(score.seconds)].map((cell) =>
            make("td", {}, String(cell))
          )
        );
      Store.top(board, "rank", ROWS).then(
        (scores) =>
          body.replaceChildren(
            scores.length ? make("table", {}, ...scores.map(row)) : "Nobody yet. You could be the first."
          ),
        () => body.replaceChildren("The scores could not be loaded. The quiz still works.")
      );
      return make("section", {}, make("h2", {}, "Best scores"), body);
    };

    const start = (chosen = "") => {
      const select = make(
        "select",
        { id: "topic" },
        make("option", { value: "" }, "All topics"),
        ...topics.map(([slug, title]) => make("option", { value: slug }, title))
      );
      select.value = titleOf[chosen] ? chosen : "";
      const best = Best.read();
      onKey = () => {};
      show(
        make(
          "p",
          {},
          `${LENGTH} questions, picked at random. After each one you see the answer and the reason. The clock stops while you read it.`
        ),
        make(
          "p",
          { class: "control" },
          make("label", { for: "topic" }, "Questions about"),
          select,
          button("Start", () => play(select.value))
        ),
        best && make("p", {}, `Your best: ${best.right} of ${LENGTH} in ${duration(best.seconds)}.`),
        scoreList()
      );
    };

    const play = (topic) => {
      const asked = pick(questions, topic);
      const missed = [];
      let milliseconds = 0;

      const ask = (i) => {
        const q = asked[i];
        const from = performance.now();
        const heading = make("h2", { class: "ask", tabindex: "-1" }, ...rich(q.ask));
        const verdict = make("div", { "aria-live": "polite" });
        const answer = (option) => {
          milliseconds += performance.now() - from;
          const isRight = option === q.right;
          if (!isRight) missed.push(q.topic);
          options.forEach((element, j) => {
            element.disabled = true;
            const tone = q.options[j] === q.right ? "t-done" : q.options[j] === option ? "t-error" : "";
            if (tone) element.classList.add(tone);
          });
          const isLast = i === asked.length - 1;
          const next = button(isLast ? "See your score" : "Next question", () =>
            isLast ? finish(topic, asked.length, missed, milliseconds) : ask(i + 1)
          );
          verdict.replaceChildren(
            make(
              "p",
              {},
              make("b", {}, isRight ? "Right. " : "Not quite. "),
              ...(isRight ? [] : ["The answer is ", ...rich(q.right), ". "]),
              ...rich(q.why)
            ),
            next
          );
          onKey = () => {};
          next.focus();
        };
        const options = q.options.map((option, j) =>
          button("", () => answer(option), { "aria-label": option.replaceAll("`", "") })
        );
        options.forEach((element, j) => element.append(`${j + 1}. `, ...rich(q.options[j])));
        onKey = (key) => options[key - 1]?.click();
        show(
          make("p", {}, `Question ${i + 1} of ${asked.length}`),
          heading,
          make("div", { class: "options" }, ...options),
          verdict
        );
        heading.focus();
      };
      ask(0);
    };

    const finish = (topic, total, missed, milliseconds) => {
      const score = {
        right: total - missed.length,
        seconds: Math.min(LONGEST, Math.max(1, Math.round(milliseconds / 1000))),
      };
      const isFull = !topic && total === LENGTH; // only the whole course counts for the list
      if (isFull) Best.keep(score);
      const scores = make("div", {}, scoreList());
      const again = [...new Set(missed)].map((slug) =>
        make("li", {}, make("a", { href: `${slug}.html` }, titleOf[slug]))
      );
      const heading = make(
        "h2",
        { class: "ask", tabindex: "-1" },
        `${score.right} of ${total}, in ${duration(score.seconds)}`
      );
      onKey = () => {};
      show(
        heading,
        again.length
          ? [make("p", {}, "Worth another look:"), make("ul", {}, ...again)]
          : make("p", {}, "Every answer was right."),
        isFull && Store.isOn() ? nameForm(score, scores) : null,
        make(
          "p",
          {},
          button("Try again", () => start(topic))
        ),
        scores
      );
      heading.focus();
    };

    /** Three letters, like in an old arcade game, so nobody has to give their name. */
    const nameForm = (score, scores) => {
      const input = make("input", { id: "name", type: "text", maxlength: 3, size: 4, autocomplete: "off" });
      const message = make("span", { role: "status" });
      const submit = make("button", {}, "Add my score");
      const add = async (event) => {
        event.preventDefault();
        const name = input.value.trim().toUpperCase();
        if (!/^[A-Z0-9]{3}$/.test(name)) return (message.textContent = "Use exactly 3 letters or digits.");
        submit.disabled = true;
        message.textContent = "Adding...";
        const mine = { name, ...score, rank: rank(score) };
        try {
          await Store.add(board, mine);
          form.replaceWith(make("p", {}, "Your score was added."));
          scores.replaceChildren(scoreList(mine));
        } catch {
          submit.disabled = false;
          message.textContent = "That did not work. Try other letters, or try again later.";
        }
      };
      const form = make(
        "form",
        { class: "control", onsubmit: add },
        make("label", { for: "name" }, "Your initials"),
        input,
        submit,
        message
      );
      return form;
    };

    start(new URLSearchParams(location.search).get("topic"));
  };

  return { mount, pick, rank, duration, LENGTH };
})();

document.addEventListener("DOMContentLoaded", () => {
  const host = document.querySelector("#quiz");
  if (host) Quiz.mount(host, JSON.parse(document.querySelector("#questions").textContent));
});
