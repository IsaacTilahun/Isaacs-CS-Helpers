/*
 * "What happens next?" Asked under the explanation, before Next gives it away.
 *
 * js/<topic>.guess.js says what to ask:
 *
 *   MyTopic.guess = (s, n, { now, next, i, steps }) => question or null
 *       s and n are the states before and after the step, now and next the whole steps
 *   MyTopic.random = () => raw input for a practice question in the quiz. Without it, one of the presets
 *
 * A question is { ask, options, right, why, parts }. The last two are optional:
 *   why     the reason, when the next step does not already give it
 *   parts   which parts of the drawing stand for an option: { A: "frame0", B: "frame1" }
 */
const Guess = (() => {
  const SETTING = "guess";

  /** The question before step i + 1, or null. */
  const at = (topic, steps, i) => {
    if (!topic.guess || i < 0 || i + 1 >= steps.length) return null;
    const now = steps[i];
    const next = steps[i + 1];
    const question = topic.guess(now.state, next.state, { now, next, i, steps });
    if (!question) return null;
    const options = [...new Set(question.options.map(String))];
    return options.length < 2 ? null : { ...question, options, right: String(question.right) };
  };

  /** A fresh example of the topic, stopped just before something worth asking about. */
  const practice = (topic) => {
    for (let tries = 0; tries < 20; tries++) {
      const parsed = topic.parseInput(topic.random ? topic.random() : Live.one(topic.presets).raw);
      if (!parsed.ok) continue;
      const steps = topic.generateSteps(parsed.input);
      const asked = steps.map((_, i) => ({ i, question: at(topic, steps, i) })).filter((q) => q.question);
      if (!asked.length) continue;
      const { i, question } = Live.one(asked);
      const draw = (j) => topic.view(steps[j].state, steps[j - 1]?.state);
      return {
        ...question,
        before: steps[i].caption,
        why: question.why || steps[i + 1].caption,
        picture: draw(i),
        after: draw(i + 1),
      };
    }
    return null;
  };

  const isOn = () => {
    try {
      return localStorage.getItem(SETTING) !== "off";
    } catch {
      return true;
    }
  };
  const remember = (on) => {
    try {
      localStorage.setItem(SETTING, on ? "on" : "off");
    } catch {
      /* it still works until the page closes */
    }
  };

  /** The row of answers, and the box that switches it off. */
  const attach = (topic, onAnswer) => {
    const { make } = Dom;
    if (!topic.guess) return { row: null, setting: null, show() {}, answerPart: () => false };
    let on = isOn();
    let question = null;
    let asked = 0;
    let right = 0;

    const row = make("div", { class: "guess" });
    const answer = (option) => {
      const { right: correct, why = "" } = question;
      const isRight = option === correct;
      asked++;
      if (isRight) right++;
      onAnswer(isRight ? "Right!" : `Not quite. The answer is: ${correct}.`, why);
    };
    const show = (steps, i, isPlaying) => {
      row.hidden = !on;
      question = on && !isPlaying ? at(topic, steps, i) : null;
      if (!question)
        return row.replaceChildren(
          asked ? make("span", { class: "tally" }, `${right} of ${asked} guesses right`) : ""
        );
      row.replaceChildren(
        make("b", {}, question.ask),
        ...question.options.map((option) =>
          make("button", { type: "button", onclick: () => answer(option) }, option)
        )
      );
    };
    /** A click on a part of the drawing that stands for an option. */
    const answerPart = (key) => {
      const option =
        question && Object.keys(question.parts || {}).find((name) => question.parts[name] === key);
      if (option === undefined || option === null) return false;
      answer(option);
      return true;
    };
    const isPart = (key) => !!question && Object.values(question.parts || {}).includes(key);

    const box = make("input", { type: "checkbox" });
    box.checked = on;
    const setting = make("label", { class: "asks" }, box, "Ask me to guess the next step");
    box.addEventListener("change", () => {
      on = box.checked;
      remember(on);
      onAnswer(null);
    });
    return { row, setting, show, answerPart, isPart };
  };

  return { at, practice, attach };
})();
