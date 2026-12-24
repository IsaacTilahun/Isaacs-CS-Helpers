/* Fit an S-curve to yes/no answers with gradient descent. One input, so everything can be drawn. */
const LogisticRegression = (VISUALIZATIONS.LogisticRegression = (() => {
  const RATE = 0.1;
  const STOPS = [10, 100, 1000, 10000]; // the numbers of small steps after which to look again
  const squash = (z) => 1 / (1 + Math.exp(-z));

  /** Reads lines like "4 yes". A point is [hours, 1 for passed or 0 for failed]. */
  const readPoints = (text) => {
    const lines = Live.rows(text);
    if (lines.length < 2) return { error: "Enter at least two students, one per line, like: 4 yes" };
    if (lines.length > 200) return { error: Parse.over(lines.length, 200, "students") };
    const points = [];
    for (const line of lines) {
      const m = line.match(/^(\d+(?:\.\d+)?)[\s,]+(yes|no)$/i);
      if (!m || +m[1] > 10)
        return { error: `"${line.slice(0, 24)}": write hours from 0 to 10, then yes or no, like 4 yes.` };
      points.push([+m[1], m[2].toLowerCase() === "yes" ? 1 : 0]);
    }
    return { points };
  };

  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const loss = (points, w, b) =>
    mean(
      points.map(([x, y]) => {
        const z = w * x + b;
        return Math.log(1 + Math.exp(-Math.abs(z))) + Math.max(z, 0) - y * z; // cross-entropy, without overflow
      })
    );
  /** How steeply the loss rises with w and with b. */
  const gradient = (points, w, b) => {
    const gaps = points.map(([x, y]) => squash(w * x + b) - y);
    return { w: mean(gaps.map((gap, i) => gap * points[i][0])), b: mean(gaps) };
  };

  const f = (v) =>
    v
      .toFixed(2)
      .replace(/^-(0\.00)$/, "$1")
      .replace("-", "\u2212");
  const percent = (p) => `${Math.round(100 * p)}%`;

  const students = (rows) => rows.join("\n");
  const OVERLAP = students(["1 no", "2 no", "3 no", "4 yes", "5 no", "6 yes", "7 yes", "8 yes", "9 yes"]);

  return {
    colours: {
      active: "The curve: the chance of passing",
      done: "The hours you asked about",
      error: "How far off the curve is",
    },
    squash,
    loss,
    gradient,
    fields: [
      { name: "ask", label: "Hours to ask about", type: "text", numeric: true, hint: "0 to 10." },
      {
        name: "points",
        label: "Students",
        type: "lines",
        rows: 9,
        hint: "One per line: hours studied, then yes or no for passing.",
      },
    ],
    presets: [
      { label: "Studying helps", raw: { ask: "6", points: OVERLAP } },
      {
        label: "A perfect split",
        raw: {
          ask: "4",
          points: students(["1 no", "2 no", "3 no", "4 no", "6 yes", "7 yes", "8 yes", "9 yes"]),
        },
      },
      {
        label: "More hours, worse result",
        raw: {
          ask: "7",
          points: students(["1 yes", "2 yes", "3 yes", "4 no", "5 yes", "6 no", "8 no", "9 no"]),
        },
      },
      {
        label: "Hours do not matter",
        raw: {
          ask: "9",
          points: students([
            "1 yes",
            "2 no",
            "4 no",
            "4 yes",
            "5 yes",
            "5 yes",
            "6 yes",
            "6 no",
            "8 no",
            "9 yes",
          ]),
        },
      },
    ],
    parseInput(raw) {
      const { points, error } = readPoints(raw.points);
      if (error) return { ok: false, error };
      const text = String(raw.ask ?? "").trim();
      return /^\d+(\.\d+)?$/.test(text) && +text <= 10
        ? { ok: true, input: { points, ask: +text } }
        : { ok: false, error: "The hours to ask about must be a number from 0 to 10." };
    },

    generateSteps({ points, ask }) {
      let w = 0;
      let b = 0;
      let taken = 0;
      let curve = false;
      let gaps = false;
      let border = null;
      let asked = null;
      const { steps, say } = Track(() => ({
        points,
        w,
        b,
        taken,
        curve,
        gaps,
        border,
        asked,
        loss: curve ? loss(points, w, b) : null,
      }));
      const descend = () => {
        const g = gradient(points, w, b);
        w -= RATE * g.w;
        b -= RATE * g.b;
        taken++;
        return g;
      };

      say(
        "Each dot is a student. Top dots passed, bottom dots failed. How likely is a pass after some number of hours?"
      );
      curve = true;
      say("Start by knowing nothing: w = 0 and b = 0. The curve says 50% for everybody.");
      gaps = true;
      say("Each red line shows how far off the curve is for one student. We want these lines to be short.");
      const g = descend();
      say(
        `The slope of the loss for w is ${f(
          g.w
        )}. Go the other way, downhill: w = 0 \u2212 ${RATE} \u00b7 (${f(g.w)}) = ${f(w)}. Do the same for b.`
      );
      for (const stop of STOPS) {
        const before = loss(points, w, b);
        while (taken < stop) descend();
        const after = loss(points, w, b);
        say(
          `After ${stop} small steps. The loss went from ${f(before)} to ${f(after)}${
            before - after < 0.005 ? ", so it has almost stopped changing" : ""
          }.`
        );
      }
      gaps = false;
      const classes = new Set(points.map(([, y]) => y)).size;
      const highest = Math.max(...points.filter(([, y]) => !y).map(([x]) => x));
      const lowest = Math.min(...points.filter(([, y]) => y).map(([x]) => x));
      const middle = -b / w;
      if (Math.abs(w) < 0.02)
        say(
          `The curve is flat, at ${percent(
            squash(w * 5 + b)
          )} for everybody. Knowing the hours does not help you guess here.`
        );
      else if (middle >= 0 && middle <= 10) {
        border = middle;
        const [left, right] = w > 0 ? ["fail", "pass"] : ["pass", "fail"];
        say(
          classes === 2 && highest < lowest
            ? `The border is at ${middle.toFixed(
                1
              )} hours. No dot is on the wrong side, so more steps would make the curve steeper forever. That is overconfident.`
            : `The curve crosses 50% at ${middle.toFixed(
                1
              )} hours. That is the border: guess ${left} on the left and ${right} on the right.`
        );
      } else
        say(
          `The curve never crosses 50% here, so the guess is always ${
            squash(w * 5 + b) > 0.5 ? "pass" : "fail"
          }.`
        );
      const z = w * ask + b;
      asked = ask;
      say(
        `Ask about ${ask} hours: w \u00b7 x + b = ${f(w)} \u00b7 ${ask} ${b < 0 ? "\u2212" : "+"} ${f(
          Math.abs(b)
        )} = ${f(z)}. The curve turns that into ${percent(squash(z))}, so guess ${
          squash(z) >= 0.5 ? "pass" : "fail"
        }.`
      );
      return steps;
    },
  };
})());
