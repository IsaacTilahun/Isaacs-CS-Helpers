/* Copying a string into an array that may be too small, one byte at a time. */
const CStrings = (VISUALIZATIONS.CStrings = (() => {
  const NAME = "hey";
  const CALLS = {
    strcpy: (n) => ["strcpy(dest, src);"],
    strncpy: (n) => [`strncpy(dest, src, ${n});`],
    safe: (n) => [`strncpy(dest, src, ${n});`, `dest[${n - 1}] = '\\0';`],
  };
  const code = ({ text, size, call }) => [`char src[] = "${text}";`, `char dest[${size}];`, `char name[4] = "${NAME}";`, ...CALLS[call](size), `printf("%s", dest);`];
  return {
    id: "c-strings",
    codeTitle: "Program",
    pseudocode: code,
    fields: [
      { name: "text", label: "Text to copy", type: "text", hint: "Up to 11 letters." },
      { name: "size", label: "Size of dest", type: "text", numeric: true, hint: "3 to 8." },
      { name: "call", label: "Copy with", type: "select", options: [["strcpy", "strcpy"], ["strncpy", "strncpy"], ["safe", "strncpy, then add the \\0 yourself"]] },
    ],
    presets: [
      { label: "It fits", raw: { text: "cat", size: "6", call: "strcpy" } },
      { label: "One byte short", raw: { text: "kitten", size: "6", call: "strcpy" } },
      { label: "strncpy, no ending", raw: { text: "kitten", size: "6", call: "strncpy" } },
      { label: "strncpy, done right", raw: { text: "kitten", size: "6", call: "safe" } },
    ],
    parseInput(raw) {
      const text = String(raw.text ?? "").trim();
      if (!/^[A-Za-z0-9]{1,11}$/.test(text)) return { ok: false, error: "Use 1 to 11 letters or digits." };
      const n = Parse.whole(raw.size, { name: "The size", lo: 3, hi: 8 });
      if (n.error) return { ok: false, error: n.error };
      if (raw.call === "strcpy" && text.length > n.value + 3) return { ok: false, error: `That would write past both arrays. Use at most ${n.value + 3} letters here.` };
      return { ok: true, input: { text, size: n.value, call: raw.call } };
    },
    generateSteps({ text, size, call }) {
      // dest and name are neighbours in one stretch of memory. null is junk.
      const mem = [...Array(size).fill(null), ...NAME, 0];
      const src = [...text, 0], hurt = [];
      let hot = null, from = null, read = [], printed = null;
      const { steps, say } = Track(() => ({ src, mem, size, hot, from, read, hurt, printed }));
      const ch = (c) => (c === 0 ? "\\0" : c);
      say(`dest has ${size} bytes of junk. "${text}" needs ${src.length}: ${text.length} for the letters and 1 for the \\0 that ends it.`, {}, 1);
      const last = call === "strcpy" ? src.length : Math.min(size, src.length);
      for (let i = 0; i < last; i++) {
        mem[i] = src[i];
        hot = from = i;
        const out = i >= size;
        if (out) hurt.push(i);
        say(out ? `strcpy never checks the size. '${ch(src[i])}' lands outside dest, on top of name[${i - size}].` : src[i] === 0 ? `Copy the \\0. The string in dest now has an end.` : `Copy '${src[i]}' into dest[${i}].`, {}, 4);
      }
      from = null;
      if (call !== "strcpy") {
        if (last < size) {
          for (let i = last; i < size; i++) mem[i] = 0;
          hot = null;
          if (size > last) say(`strncpy fills the rest of dest with \\0.`, {}, 4);
        } else if (src.length > size) {
          hot = null;
          say(`strncpy stops after ${size} bytes. It ran out of room before the \\0, so dest has no end.`, {}, 4);
        }
        if (call === "safe") {
          mem[size - 1] = 0;
          hot = size - 1;
          say(`Put a \\0 in the last place yourself. ${src.length > size ? "The text is cut short, but it is a proper string." : "It was already there, and that is fine."}`, {}, 5);
        }
      }
      hot = null;
      const line = code({ text, size, call }).length;
      const end = mem.indexOf(0);
      read = mem.slice(0, end + 1).map((_, i) => i);
      printed = mem.slice(0, end).join("");
      const over = end >= size;
      say(over && !hurt.length ? `printf reads until it meets a \\0. The first one is in name, so it prints "${printed}".` : `printf reads until it meets a \\0, and prints "${printed}".`, { over: over && !hurt.length }, line);
      if (hurt.length) {
        const rest = mem.slice(size), stop = rest.indexOf(0);
        say(`dest looks fine, but nobody touched name on purpose and it now holds "${rest.slice(0, stop).join("")}".`, { name: true }, line);
      }
      return steps;
    },
  };
})());
