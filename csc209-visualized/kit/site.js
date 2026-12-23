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

  document.querySelector(".masthead").innerHTML = `
    <div class="wrap">
      ${i < 0 ? "" : `<a href="index.html">${code} ${COURSE.name}</a>`}
      <button type="button" class="theme"></button>
    </div>`;
  document.querySelector(".foot").innerHTML = `
    <div class="wrap">
      <p>Student-made. Not affiliated with or endorsed by the University of Toronto. <a href="${ALL_COURSES}">Other courses</a></p>
    </div>`;

  const pager = document.querySelector(".pager");
  if (pager) {
    const link = (v, label) => (v ? `<a href="${v.slug}.html">${label}: ${v.title}</a>` : "<span></span>");
    pager.innerHTML = link(list[i - 1], "Previous") + link(list[i + 1], "Next");
  }

  const btn = document.querySelector(".theme");
  const label = () => { btn.textContent = Theme.isDark() ? "Light" : "Dark"; };
  btn.addEventListener("click", () => { Theme.set(Theme.isDark() ? "light" : "dark"); label(); });
  label();
});
