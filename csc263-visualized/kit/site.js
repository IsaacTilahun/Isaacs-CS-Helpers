/* The header and footer around every page, and the light or dark switch. */
const ALL_COURSES = "https://isaactilahun.github.io/cs-visualized/";

/* Set before first paint so a saved choice never flashes the wrong theme. */
const Theme = {
  get() {
    try {
      return localStorage.getItem("theme");
    } catch {
      return null;
    }
  },
  set(v) {
    document.documentElement.dataset.theme = v;
    try {
      localStorage.setItem("theme", v);
    } catch {
      /* private mode: lasts for this page */
    }
  },
  isDark() {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  },
};
if (Theme.get()) document.documentElement.dataset.theme = Theme.get();

/* The mark: a root and its two children. */
const MARK = `<svg class="mark" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 7v3M4 13v-3h12v3"/><path class="root" d="M7 1h6v6H7z"/><path d="M1.5 13h5v5h-5zM13.5 13h5v5h-5z"/></svg>`;

document.addEventListener("DOMContentLoaded", () => {
  const list = COURSE.visualizations;
  const code = COURSE.code.toUpperCase();
  const i = list.findIndex((v) => v.slug === document.body.dataset.page);

  const link = (v, label) => (v ? `<a href="${v.slug}.html" title="${v.title}">${label}</a>` : "");
  document.querySelector(".masthead").innerHTML = `
    <div class="wrap">
      <a href="${ALL_COURSES}" aria-label="Isaac's CS Course Helpers" title="Isaac's CS Course Helpers">${MARK}</a>
      <a class="home" href="index.html"><b>${code}</b><span>${COURSE.name}</span></a>
      <nav class="turn" aria-label="Topics">${
        i < 0 ? "" : link(list[i - 1], "Previous") + link(list[i + 1], "Next topic")
      }</nav>
      <button type="button" class="theme"></button>
    </div>`;
  document.querySelector(".foot").innerHTML = `
    <p><a href="${ALL_COURSES}">Isaac's CS Course Helpers</a>. Student-made. Not affiliated with or endorsed by the University of Toronto.</p>`;

  const btn = document.querySelector(".theme");
  const label = () => {
    btn.textContent = Theme.isDark() ? "Light" : "Dark";
  };
  btn.addEventListener("click", () => {
    Theme.set(Theme.isDark() ? "light" : "dark");
    label();
  });
  label();

  // Course page: the picture follows the topic being pointed at.
  const rows = [...document.querySelectorAll(".topics li")];
  for (const row of rows) {
    const pick = () => rows.forEach((r) => r.classList.toggle("on", r === row));
    row.addEventListener("pointerenter", pick);
    row.addEventListener("focusin", pick);
  }
});
