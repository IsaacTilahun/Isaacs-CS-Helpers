/* Light or dark. Loaded in the head, so a saved choice applies before anything is drawn. */
(() => {
  const root = document.documentElement;
  const saved = () => {
    try {
      return localStorage.getItem("theme");
    } catch {
      return null;
    }
  };
  const save = (theme) => {
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* private window: lasts for this page */
    }
  };
  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;

  if (saved()) root.dataset.theme = saved();
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme");
    const label = () => (button.textContent = isDark() ? "Light" : "Dark");
    button.addEventListener("click", () => {
      root.dataset.theme = isDark() ? "light" : "dark";
      save(root.dataset.theme);
      label();
    });
    label();
  });
})();
