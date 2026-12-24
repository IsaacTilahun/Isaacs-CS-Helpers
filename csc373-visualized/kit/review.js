/*
 * Topics that went wrong in a quiz come back: after 1 day, then 3, then 9.
 * Kept in this browser only. One list for all courses: { "csc263/heap": { gap, due } }.
 */
const Review = (() => {
  const KEY = "review";
  const DAY = 24 * 60 * 60 * 1000;
  const LAST_GAP = 9;

  /** What to remember about a topic after one more answer, or null for nothing. */
  const after = (entry, isRight, now) => {
    if (!isRight) return { gap: 1, due: now + DAY };
    if (!entry || entry.due > now) return entry || null; // too soon to count
    const gap = entry.gap * 3;
    return gap > LAST_GAP ? null : { gap, due: now + gap * DAY };
  };

  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  };
  const record = (topic, isRight, now = Date.now()) => {
    const list = read();
    const entry = after(list[topic], isRight, now);
    if (entry) list[topic] = entry;
    else delete list[topic];
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* the quiz works without it */
    }
  };
  /** The topics whose time has come, such as ["csc263/heap"]. */
  const due = (now = Date.now()) =>
    Object.entries(read())
      .filter(([, entry]) => entry.due <= now)
      .map(([topic]) => topic);

  /** Fill in <p class="due" hidden>: links to what is due, out of the links on this page. */
  const show = (host) => {
    const links = due()
      .map((topic) => document.querySelector(`a[data-topic="${topic}"]`))
      .filter(Boolean);
    if (!links.length) return;
    host.hidden = false;
    host.append("You missed these in a quiz. Time to look again: ");
    links.forEach((link, i) => {
      const copy = document.createElement("a");
      copy.href = link.href;
      copy.textContent = link.dataset.title;
      host.append(i ? ", " : "", copy);
    });
    host.append(".");
  };

  return { after, record, due, show };
})();

document.addEventListener("DOMContentLoaded", () => {
  const host = document.querySelector(".due");
  if (host) Review.show(host);
});
