/* The light or dark switch, and tapping a box open where there is no hover. */
const root = document.documentElement, theme = document.querySelector(".theme");
const dark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
const label = () => { theme.textContent = dark() ? "Light" : "Dark"; };
theme.addEventListener("click", () => {
  root.dataset.theme = dark() ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch { /* private mode: lasts for this page */ }
  label();
});
label();

const boxes = [...document.querySelectorAll(".tile")];
for (const box of boxes) {
  box.querySelector("h2 a").addEventListener("click", (e) => {
    // The first tap opens the box, the second follows the link.
    if (box.classList.contains("open") || (matchMedia("(hover: hover)").matches && innerWidth > 720)) return;
    e.preventDefault();
    boxes.forEach((b) => b.classList.toggle("open", b === box));
  });
}
