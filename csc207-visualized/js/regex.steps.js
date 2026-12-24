/* A backtracking matcher for simple patterns, showing what it tries. */
const Regex = (VISUALIZATIONS.Regex = (() => {
  const LIMIT = 3000;
  /* Split a pattern into {src, test, min, max}. */
  const compile = (p) => {
    const out = [];
    let i = 0;
    while (i < p.length) {
      let src = p[i];
      let test;
      if (src === "\\") {
        src = p.slice(i, i + 2);
        const cls = { "\\d": /[0-9]/, "\\w": /[A-Za-z0-9_]/, "\\.": /\./ }[src];
        if (!cls) return { error: `${src} is not supported. Use \\d, \\w or \\. here.` };
        test = cls;
      } else if (src === "[") {
        const end = p.indexOf("]", i);
        const body = end < 0 ? "" : p.slice(i + 1, end);
        if (!/^(\^?)([A-Za-z0-9](-[A-Za-z0-9])?)+$/.test(body))
          return { error: "Write a class like [abc] or [a-z]." };
        src = p.slice(i, end + 1);
        try {
          test = new RegExp(src);
        } catch {
          return { error: `The range in ${src} runs backwards.` };
        }
      } else if (src === ".") test = /[^]/;
      else if (/[A-Za-z0-9 @_-]/.test(src)) {
        const c = src;
        test = { test: (x) => x === c };
      } else
        return {
          error: /[*+?]/.test(src)
            ? `${src} needs something before it to repeat.`
            : `"${src}" is not supported here.`,
        };
      i += src.length;
      const q = /[*+?]/.test(p[i] || "") ? p[i++] : "";
      out.push({
        src: src + q,
        one: src,
        test,
        min: q === "+" || !q ? 1 : 0,
        max: q === "*" || q === "+" ? Infinity : 1,
      });
    }
    return { tokens: out };
  };
  const run = (tokens, text) => {
    let from = 0;
    let used = [];
    let tok = null;
    let pos = null;
    let bad = false;
    let result = null;
    const { steps, say } = Track(() => ({
      tokens: tokens.map((t) => t.src),
      text,
      from,
      used,
      tok,
      pos,
      bad,
      result,
    }));
    const NAMES = { "\\d": "digit", "\\w": "letter, digit or _", ".": "character" };
    /** Why token t cannot take the character at i. */
    const misfit = (t, i) => {
      if (i >= text.length) return `No characters are left, so ${t.one} has nothing to match.`;
      if (NAMES[t.one]) return `${t.one} needs a ${NAMES[t.one]}, and "${text[i]}" is not one.`;
      if (t.one[0] === "[") return `"${text[i]}" is not one of ${t.one}.`;
      return `The pattern needs "${t.one.at(-1)}" here, but the text has "${text[i]}".`;
    };
    say(
      `Look for ${tokens
        .map((t) => t.src)
        .join("")}. Try to fit it starting at the first character. If that fails, start one further along.`
    );
    const go = (k, i) => {
      if (steps.length > LIMIT) throw new Error("limit");
      if (k === tokens.length) return true;
      const t = tokens[k];
      let n = 0;
      while (n < t.max && i + n < text.length && t.test.test(text[i + n])) n++;
      tok = k;
      bad = n < t.min;
      pos = i + n;
      used = [...used.slice(0, k), n];
      const plain = t.max === 1 && t.min === 1;
      if (bad) {
        pos = i;
        // Failing on the very first part means moving on at once, so say both together.
        const restart =
          k > 0 || i >= text.length
            ? ""
            : i + 1 < text.length
            ? ` Start again at "${text[i + 1]}".`
            : " Only the end of the text is left to try.";
        say(misfit(t, i) + restart);
        used = used.slice(0, k);
        bad = false;
        return false;
      }
      say(
        plain
          ? `${t.one} fits "${text[i]}".`
          : n
          ? `${t.src} takes as much as it can: "${text.slice(i, i + n)}".`
          : `${t.src} is allowed to match nothing, and here it does.`
      );
      for (; ; n--) {
        if (go(k + 1, i + n)) return true;
        if (n - 1 < t.min || plain) break;
        tok = k;
        used = [...used.slice(0, k), n - 1];
        pos = i + n - 1;
        say(`The rest did not fit, so ${t.src} gives back "${text[i + n - 1]}" and we try again.`);
      }
      used = used.slice(0, k);
      return false;
    };
    for (from = 0; from <= text.length; from++) {
      used = [];
      if (from && from < text.length && steps.at(-1).state.tok !== 0) {
        tok = null;
        pos = from;
        say(`No match from there. Start again at "${text[from]}".`);
      }
      if (go(0, from)) {
        const len = used.reduce((a, b) => a + b, 0);
        result = [from, from + len];
        tok = pos = null;
        say(
          len
            ? `Match: "${text.slice(from, from + len)}".`
            : "Match: the empty string. This pattern is happy with nothing at all."
        );
        return steps;
      }
    }
    from = text.length;
    used = [];
    tok = pos = null;
    result = false;
    say("Every starting point failed. There is no match.");
    return steps;
  };
  return {
    colours: { active: "Being compared", done: "Matched", error: "Does not fit" },
    compile,
    fields: [
      {
        name: "pattern",
        label: "Pattern",
        type: "text",
        hint: "Letters, digits, . \\d \\w [a-z], and * + ? after any of them.",
      },
      { name: "text", label: "Text", type: "text", hint: "Any text to search in." },
    ],
    presets: [
      { label: "Find a number", raw: { pattern: "\\d+", text: "room 263" } },
      { label: "Giving back", raw: { pattern: "a.*b", text: "xaabcbd" } },
      { label: "Optional letter", raw: { pattern: "colou?r", text: "a color" } },
      { label: "No match", raw: { pattern: "ab+c", text: "abbd" } },
      { label: "Matches nothing", raw: { pattern: "x*", text: "abc" } },
    ],
    parseInput(raw) {
      const p = String(raw.pattern ?? "");
      const text = String(raw.text ?? "");
      if (!p) return { ok: false, error: "Enter a pattern." };
      const c = compile(p);
      if (c.error) return { ok: false, error: c.error };
      if (!text.length) return { ok: false, error: "Enter some text to search in." };
      const over =
        Parse.over(c.tokens.length, 40, "parts in the pattern") ||
        Parse.over(text.length, 100, "characters of text");
      if (over) return { ok: false, error: over };
      try {
        run(c.tokens, text);
      } catch {
        return { ok: false, error: "That takes more than 3,000 steps. Use a shorter text or fewer stars." };
      }
      return { ok: true, input: { pattern: p, text } };
    },
    generateSteps: ({ pattern, text }) => run(compile(pattern).tokens, text),
  };
})());
