/* A spam filter: multiply in one word at a time and watch the two chances move. */
const NaiveBayes = (VISUALIZATIONS.NaiveBayes = (() => {
  const LABELS = ["spam", "normal"];
  const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];

  /** Reads lines like "spam: win money now". */
  const readMails = (text) => {
    const lines = Live.rows(text);
    if (lines.length > 100) return { error: Parse.over(lines.length, 100, "messages") };
    const mails = [];
    for (const line of lines) {
      const m = line.match(/^(spam|normal)\s*:\s*(.*)$/i);
      const words = m ? wordsOf(m[2]) : [];
      if (!words.length)
        return { error: `"${line.slice(0, 24)}": start with spam: or normal: and then write the message.` };
      if (words.length > 30) return { error: Parse.over(words.length, 30, "words in one message") };
      mails.push({ label: m[1].toLowerCase(), words });
    }
    const missing = LABELS.find((label) => !mails.some((mail) => mail.label === label));
    return missing ? { error: `There should be at least one ${missing} message to learn from.` } : { mails };
  };

  const MAILS = [
    "spam: win free money",
    "spam: free money now",
    "normal: lunch at noon",
    "normal: free for lunch",
    "normal: notes for the exam",
  ].join("\n");
  const percent = (p) =>
    `${p > 0.99 && p < 1 ? "over 99" : p < 0.01 && p > 0 ? "under 1" : Math.round(100 * p)}%`;

  return {
    colours: { active: "The word being used", b: "Spam", bsoft: "Normal" },
    percent,
    fields: [
      { name: "message", label: "New message", type: "text", hint: "Up to 20 words." },
      {
        name: "add",
        label: "Add 1 to every count",
        type: "select",
        options: [
          ["yes", "Yes"],
          ["no", "No"],
        ],
      },
      {
        name: "mails",
        label: "Messages to learn from",
        type: "lines",
        rows: 6,
        hint: "One per line, starting with spam: or normal:",
      },
    ],
    presets: [
      { label: "Free money", raw: { message: "free money", add: "yes", mails: MAILS } },
      { label: "Free lunch", raw: { message: "free lunch", add: "yes", mails: MAILS } },
      { label: "One 0 decides everything", raw: { message: "free money at noon", add: "no", mails: MAILS } },
      { label: "The same, adding 1", raw: { message: "free money at noon", add: "yes", mails: MAILS } },
    ],
    parseInput(raw) {
      const { mails, error } = readMails(raw.mails);
      if (error) return { ok: false, error };
      const message = wordsOf(String(raw.message ?? ""));
      if (!message.length) return { ok: false, error: "Type a message with at least one word." };
      if (message.length > 20) return { ok: false, error: Parse.over(message.length, 20, "words") };
      return { ok: true, input: { message, mails, extra: raw.add === "no" ? 0 : 1 } };
    },

    generateSteps({ message, mails, extra }) {
      const known = new Set(mails.flatMap((mail) => mail.words)).size;
      const learned = LABELS.map((label) => {
        const own = mails.filter((mail) => mail.label === label);
        const words = own.flatMap((mail) => mail.words);
        return {
          label,
          mails: own.length,
          words: words.length,
          count: (w) => words.filter((x) => x === w).length,
        };
      });
      const scores = [null, null]; // each class's product so far
      const rows = [];
      let now = -1;
      const share = () => {
        const [spam, normal] = scores;
        if (spam === null) return null;
        return spam + normal === 0 ? [0, 0] : [spam / (spam + normal), normal / (spam + normal)];
      };
      const { steps, say } = Track(() => ({ message, mails, now, rows, extra, share: share() }));

      say(
        `Is "${Draw.some(message, 6, " ")}" spam? Learn from ${
          mails.length
        } messages that are already sorted.`
      );
      learned.forEach((c, j) => (scores[j] = c.mails / mails.length));
      say(
        `Before reading a word: ${learned[0].mails} of the ${
          mails.length
        } messages were spam. So start at ${percent(share()[0])} spam.`
      );
      message.forEach((word, i) => {
        now = i;
        const counts = learned.map((c) => c.count(word));
        const chances = learned.map((c, j) => (counts[j] + extra) / (c.words + extra * known));
        const before = share();
        chances.forEach((p, j) => (scores[j] *= p));
        const biggest = Math.max(...scores);
        if (biggest) scores.forEach((_, j) => (scores[j] /= biggest)); // keep the numbers from vanishing
        rows.push({
          word,
          counts,
          of: learned.map((c) => c.words),
          sums: learned.map((c, j) => [counts[j] + extra, c.words + extra * known]),
        });
        const after = share();
        const said = `"${word}" is ${counts[0]} of the ${learned[0].words} spam words and ${counts[1]} of the ${learned[1].words} normal ones.`;
        const zero = chances.indexOf(0);
        say(
          after[0] + after[1] === 0
            ? before[0] + before[1] === 0
              ? `${said} It makes no difference: both sides stay at 0.`
              : `${said} Now both sides are 0, so the filter cannot decide at all.`
            : zero >= 0 && before[zero] > 0
            ? `${said} That multiplies ${LABELS[zero]} by 0, and nothing can bring it back.`
            : Math.abs(after[0] - before[0]) < 0.005
            ? `${said} That hardly changes anything.`
            : `${said} So spam goes ${after[0] > before[0] ? "up" : "down"}, from ${percent(
                before[0]
              )} to ${percent(after[0])}.`
        );
      });
      now = -1;
      const [spam, normal] = share();
      say(
        spam + normal === 0
          ? "No answer. A word that one side never saw should not decide everything. Adding 1 to every count fixes this."
          : `The answer is ${spam > normal ? "spam" : "normal"}, ${percent(
              Math.max(spam, normal)
            )} sure. It is called naive because it treats every word as if it had nothing to do with the others.`,
        { end: true }
      );
      return steps;
    },
  };
})());
