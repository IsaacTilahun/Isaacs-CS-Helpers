/* Two helpers for working with the page: make an element, and update one in place. */
const Dom = (() => {
  /** make("button", { type: "button", onclick: fn }, "Next") */
  const make = (tag, attributes = {}, ...children) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (typeof value === "function") element.addEventListener(name.slice(2), value);
      else if (value !== undefined && value !== false)
        element.setAttribute(name, value === true ? "" : value);
    }
    element.append(...children.filter((child) => child !== null && child !== undefined));
    return element;
  };

  const keyOf = (node) => (node.nodeType === Node.ELEMENT_NODE ? node.getAttribute("data-k") : null);

  const copyAttributes = (from, to) => {
    for (const { name } of [...to.attributes]) if (!from.hasAttribute(name)) to.removeAttribute(name);
    for (const { name, value } of from.attributes)
      if (to.getAttribute(name) !== value) to.setAttribute(name, value);
  };

  const matchChildren = (current, wanted) => {
    const byKey = new Map();
    for (const child of current.children) if (keyOf(child) !== null) byKey.set(keyOf(child), child);

    let cursor = current.firstChild;
    for (const want of [...wanted.childNodes]) {
      const key = keyOf(want);
      let have = key !== null ? byKey.get(key) : cursor && keyOf(cursor) === null ? cursor : null;
      if (!have || have.nodeName !== want.nodeName) {
        current.insertBefore(document.importNode(want, true), cursor);
        continue;
      }
      if (have === cursor) cursor = cursor.nextSibling;
      else current.insertBefore(have, cursor);

      if (have.nodeType === Node.ELEMENT_NODE) {
        copyAttributes(want, have);
        matchChildren(have, want);
      } else if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue;
    }
    while (cursor) {
      const next = cursor.nextSibling;
      cursor.remove();
      cursor = next;
    }
  };

  /**
   * Make `host` look like `html`. Elements with the same data-k are kept, so
   * only what really changed moves, and CSS can animate it.
   */
  const update = (host, html) => {
    const template = document.createElement("template");
    template.innerHTML = html;
    matchChildren(host, template.content);
  };

  return { make, update };
})();
