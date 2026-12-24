/* "Find a topic" on the front page. The list, TOPICS, is written by build.js. */
const Search = (() => {
  const plain = (text) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  /** Whether some word in the text starts with this. */
  const has = (text, start) => ` ${text}`.includes(` ${start}`);

  /** The topics in which every typed word turns up. A word in the title counts most, then in the terms. */
  const find = (topics, typed) => {
    const wanted = plain(typed).split(" ").filter(Boolean);
    if (!wanted.length) return [];
    const scored = topics.map((topic) => {
      const places = [`${topic.code} ${topic.title}`, topic.terms, topic.text].map(plain);
      const scores = wanted.map((word) => 3 - places.findIndex((place) => has(place, word)));
      return { topic, score: scores.some((n) => n > 3) ? 0 : scores.reduce((sum, n) => sum + n, 0) };
    });
    return scored
      .filter(({ score }) => score)
      .sort((a, b) => b.score - a.score)
      .map(({ topic }) => topic);
  };

  const attach = () => {
    const form = document.querySelector(".search");
    const input = form.querySelector("input");
    const list = form.querySelector("ul");
    const status = form.querySelector("[role=status]");
    form.hidden = false; // without JavaScript there is nothing to search with
    const show = () => {
      const found = find(TOPICS, input.value).slice(0, 8);
      list.replaceChildren(
        ...found.map(({ href, code, title }) => {
          const link = document.createElement("a");
          link.href = href;
          link.textContent = `${code} ${title}`;
          const item = document.createElement("li");
          item.append(link);
          return item;
        })
      );
      status.textContent = input.value.trim() && !found.length ? "No topic matches that." : "";
    };
    input.addEventListener("input", show);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      list.querySelector("a")?.click();
    });
    show(); // the browser may have kept the text from last time
  };
  if (typeof document !== "undefined") attach();
  return { find };
})();
if (typeof module !== "undefined") module.exports = Search;
