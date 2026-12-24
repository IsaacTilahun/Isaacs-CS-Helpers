/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
NaiveBayes.live = {
  picks: ["add"],
  box: { label: "Word", value: "lunch", size: 8 },
  buttons: [
    {
      t: "Add to the message",
      then: "new",
      do: (raw, { x }) =>
        /[\p{L}\p{N}]/u.test(x) ? { ...raw, message: `${raw.message} ${x}` } : "Type a word first.",
    },
  ],
  hits: [
    {
      on: /^w(\d+)$/,
      says: "Take this word out",
      then: "end",
      do: (raw, { m, s }) =>
        s.message.length > 1
          ? { ...raw, message: Live.without(s.message, m[1]).join(" ") }
          : "Leave at least one word in the message.",
    },
    {
      on: /^m(\d+)$/,
      only: "tr",
      says: "Switch between spam and normal",
      then: "end",
      do: (raw, { m }) => {
        const mails = Live.rows(raw.mails);
        const isSpam = /^spam/i.test(mails[m[1]]);
        mails[m[1]] = mails[m[1]].replace(/^\w+/, isSpam ? "normal" : "spam");
        return { ...raw, mails: mails.join("\n") };
      },
    },
  ],
  tip: "Click a word of the message to take it out. Click a learned message to switch it between spam and normal.",
};
