/* The header and footer around every page, and the light or dark switch. */
const ALL_COURSES = "https://isaactilahun.github.io/cs-visualized/";

/* Set before first paint so a saved choice never flashes the wrong theme. */
const Theme = {
  get() { try { return localStorage.getItem("theme"); } catch { return null; } },
  set(v) {
    document.documentElement.dataset.theme = v;
    try { localStorage.setItem("theme", v); } catch { /* private mode: lasts for this page */ }
  },
  isDark() {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  },
};
if (Theme.get()) document.documentElement.dataset.theme = Theme.get();

document.addEventListener("DOMContentLoaded", () => {
  const list = COURSE.visualizations, code = COURSE.code.toUpperCase();
  const i = list.findIndex((v) => v.slug === document.body.dataset.page);

  const link = (v, label) => (v ? `<a class="on" href="${v.slug}.html" title="${v.title}">${label}</a>` : "");
  document.querySelector(".masthead").innerHTML = `
    <div class="wrap">
      ${i < 0 ? "" : `<a class="home" href="index.html"><b>${code}</b><span>${COURSE.name}</span></a>`}
      <nav class="turn" aria-label="Topics">${i < 0 ? "" : link(list[i - 1], "Previous") + link(list[i + 1], "Next topic")}</nav>
      <button type="button" class="theme"></button>
    </div>`;
  document.querySelector(".foot").innerHTML = `
    <p>Student-made. Not affiliated with or endorsed by the University of Toronto. <a href="${ALL_COURSES}">Other courses</a></p>`;

  const btn = document.querySelector(".theme");
  const label = () => { btn.textContent = Theme.isDark() ? "Light" : "Dark"; };
  btn.addEventListener("click", () => { Theme.set(Theme.isDark() ? "light" : "dark"); label(); });
  label();
});
