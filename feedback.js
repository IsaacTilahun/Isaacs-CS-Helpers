/*
 * The feedback form. feedback.html?page=csc369/deadlock fills in the page.
 * With a database (kit/store.js) the message is saved there and needs no account.
 * Without one, the form opens a new GitHub issue with everything filled in.
 */
document.addEventListener("DOMContentLoaded", () => {
  const ISSUES = "https://github.com/IsaacTilahun/Isaacs-CS-Helpers/issues/new";
  const form = document.querySelector(".feedback");
  const { kind, page, text } = form.elements;
  const message = form.querySelector("[role=status]");
  const send = form.querySelector("button");
  const note = form.querySelector(".note");

  page.value = (new URLSearchParams(location.search).get("page") || "").slice(0, 100);
  send.textContent = Store.isOn() ? "Send" : "Continue on GitHub";
  note.textContent = Store.isOn()
    ? "No account needed. Please leave out names and other personal details."
    : "This opens GitHub with your message filled in. You need a free GitHub account, and what you post there is public.";

  const issue = () => {
    const title = { mistake: "Mistake", confusing: "Confusing", request: "Request" }[kind.value];
    const where = page.value.trim();
    return `${ISSUES}?${new URLSearchParams({
      title: where ? `${title}: ${where}` : title,
      body: text.value.trim(),
    })}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (text.value.trim().length < 5) return (message.textContent = "Write a few words first.");
    if (!Store.isOn()) return open(issue(), "_blank", "noopener");
    send.disabled = true;
    message.textContent = "Sending...";
    try {
      await Store.add("feedback", { kind: kind.value, page: page.value.trim(), text: text.value.trim() });
      text.value = "";
      message.textContent = "Sent. Thank you.";
    } catch {
      message.textContent = "That did not work. Please try again in a moment.";
    }
    send.disabled = false;
  });
});
