/*
 * The frame around every page: masthead, footer, theme switch.
 * SITE_NAME is the only place the site's name is written.
 */
const SITE_NAME = "CS Visualized";
const SITE_HOME = "https://isaactilahun.github.io/cs-visualized/";

const COURSES = [
  ["csc148", "Introduction to Computer Science"],
  ["csc207", "Software Design"],
  ["csc209", "Software Tools and Systems Programming"],
  ["csc236", "Introduction to the Theory of Computation"],
  ["csc258", "Computer Organization"],
  ["csc263", "Data Structures and Analysis"],
  ["csc311", "Introduction to Machine Learning"],
  ["csc343", "Introduction to Databases"],
  ["csc369", "Operating Systems"],
  ["csc373", "Algorithm Design, Analysis and Complexity"],
];
/* Each course is its own repository. Sibling links work both on disk and on
   GitHub Pages because the folder and repository names are the same. */
const courseHref = (code) => `../${code}-visualized/index.html`;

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
  document.title += ` | ${SITE_NAME}`;
  const page = document.body.dataset.page;
  const link = (href, text, here) => `<a href="${href}"${here ? ' aria-current="page"' : ""}>${text}</a>`;

  document.querySelector(".masthead").innerHTML = `
    <div class="wrap">
      <a class="course" href="index.html"><span>${COURSE.code.slice(0, 3).toUpperCase()}</span><b>${COURSE.code.slice(3)}</b></a>
      <p class="course-name">${COURSE.name}</p>
      <nav aria-label="Visualizations">
        ${COURSE.visualizations.map((v) => link(`${v.slug}.html`, v.title, page === v.slug)).join("")}
        <button type="button" class="theme"></button>
      </nav>
    </div>`;

  document.querySelector(".foot").innerHTML = `
    <div class="wrap">
      <nav aria-label="Other courses">
        <h2><a href="${SITE_HOME}">${SITE_NAME}</a>, by course</h2>
        <ul>${COURSES.map(([c, name]) => `<li>${link(c === COURSE.code ? "index.html" : courseHref(c), `<b>${c.toUpperCase()}</b> ${name}`, false)}</li>`).join("")}</ul>
      </nav>
      <p>Student-made. Not affiliated with or endorsed by the University of Toronto.</p>
    </div>`;

  const btn = document.querySelector(".theme");
  const label = () => { btn.textContent = Theme.isDark() ? "Light mode" : "Dark mode"; };
  btn.addEventListener("click", () => { Theme.set(Theme.isDark() ? "light" : "dark"); label(); });
  label();
});
