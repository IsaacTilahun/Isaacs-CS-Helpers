/* Keeps the input in the address, so that a link opens the same example. */
const Share = {
  write(raw, isDefault) {
    const text = Object.entries(raw).filter(([, value]) => value !== undefined);
    const hash =
      isDefault || text.some(([, value]) => typeof value !== "string") ? "" : `#${new URLSearchParams(text)}`;
    // Browsers refuse very long addresses, and very frequent changes.
    try {
      history.replaceState(null, "", hash.length < 4000 ? hash || location.pathname : location.pathname);
    } catch {
      /* the page works without it */
    }
  },
  read() {
    return location.hash.length > 1 ? Object.fromEntries(new URLSearchParams(location.hash.slice(1))) : null;
  },
  button() {
    if (!navigator.clipboard) return null;
    const button = Dom.make("button", { type: "button", class: "share" }, "Copy link");
    button.addEventListener("click", async () => {
      await navigator.clipboard.writeText(location.href);
      button.textContent = "Copied";
      setTimeout(() => (button.textContent = "Copy link"), 1500);
    });
    return button;
  },
};
