/* Wrapping a coffee in extras, then asking the outermost one for its price. */
const Decorator = (VISUALIZATIONS.Decorator = (() => {
  const PRICE = { Coffee: 200, Milk: 50, Sugar: 10, Cream: 80 };
  /** Reads "Milk" or "Caramel=1.25". Returns { name, price in cents }, or { error }. */
  const readExtra = (word) => {
    const [name, dollars] = word.split("=");
    const known = Object.keys(PRICE).find((p) => p !== "Coffee" && p.toLowerCase() === name.toLowerCase());
    if (!/^[a-z]{1,10}$/i.test(name) || /^coffee$/i.test(name))
      return { error: `"${name.slice(0, 12)}" cannot be an extra. Use one word of up to 10 letters.` };
    const title = known ?? name[0].toUpperCase() + name.slice(1);
    if (dollars === undefined)
      return known
        ? { name: title, price: PRICE[known] }
        : { error: `Say what ${title} costs, like ${title}=1.25` };
    return /^\d{1,2}(\.\d{1,2})?$/.test(dollars)
      ? { name: title, price: Math.round(dollars * 100) }
      : { error: `The price of ${title} should be a number from 0 to 99, like 1.25.` };
  };
  const money = (c) => "$" + (c / 100).toFixed(2);
  return {
    colours: { active: "Answering now", done: "Has answered" },
    codeTitle: "One wrapper in Java",
    pseudocode: ({ extras }) => {
      const { name, price } = extras.at(-1) ?? { name: "Milk", price: PRICE.Milk };
      return [
        `class ${name} implements Drink {`,
        "  Drink inside;",
        "  double cost() {",
        `    return inside.cost() + ${(price / 100).toFixed(2)};`,
        "  }",
        "}",
      ];
    },
    PRICE,
    money,
    fields: [
      {
        name: "extras",
        label: "Extras, in the order you add them",
        type: "text",
        hint: "Milk, Sugar, Cream, or your own with a price, like Caramel=1.25.",
      },
    ],
    presets: [
      { label: "Milk and sugar", raw: { extras: "Milk Sugar" } },
      { label: "The same extra twice", raw: { extras: "Milk Milk Cream" } },
      { label: "Your own extras", raw: { extras: "Caramel=1.25 Foam=0.40 Milk" } },
      { label: "Nothing added", raw: { extras: "" } },
    ],
    parseInput(raw) {
      const list = String(raw.extras ?? "")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(readExtra);
      const odd = list.find((extra) => extra.error);
      if (odd) return { ok: false, error: odd.error };
      const over = Parse.over(list.length, 40, "extras");
      return over ? { ok: false, error: over } : { ok: true, input: { extras: list } };
    },
    generateSteps({ extras }) {
      const layers = []; // innermost first
      const totals = {};
      let at = null;
      let dir = null;
      const { steps, say } = Track(() => ({ layers, at, dir, totals, most: extras.length + 1 }));
      const code = () =>
        layers
          .slice(1)
          .slice(-4)
          .reduce((t, l) => `new ${l}(${t})`, layers.length > 5 ? "\u2026" : "new Coffee()");
      layers.push("Coffee");
      at = 0;
      say(`Start with a plain Coffee. Anything that has a cost() counts as a drink.`);
      for (const { name } of extras) {
        layers.push(name);
        at = layers.length - 1;
        say(
          `Wrap it: ${code()}. The ${name} object holds the drink inside it, and is a drink itself.`,
          {},
          2
        );
      }
      const top = layers.length - 1;
      dir = "in";
      for (let i = top; i > 0; i--) {
        at = i;
        say(
          i === top
            ? `Call cost() on the outside. ${layers[i]} does not know the full price, so it asks the drink inside.`
            : `${layers[i]} asks the drink inside it.`,
          {},
          4
        );
      }
      dir = "out";
      at = 0;
      totals[0] = PRICE.Coffee;
      say(
        top
          ? `Coffee has nothing inside. It answers ${money(PRICE.Coffee)}.`
          : `Call cost(). Coffee answers ${money(PRICE.Coffee)}. No extras, no wrapping.`
      );
      for (let i = 1; i <= top; i++) {
        at = i;
        const { price } = extras[i - 1];
        totals[i] = totals[i - 1] + price;
        say(`${layers[i]} adds ${money(price)} and passes on ${money(totals[i])}.`, {}, 4);
      }
      at = null;
      dir = null;
      say(
        `The price is ${money(totals[top])}. ${
          top ? "No class was written for this combination." : "Try adding something."
        }`
      );
      return steps;
    },
  };
})());
