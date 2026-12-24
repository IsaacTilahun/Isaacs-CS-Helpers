/* Wrapping a coffee in extras, then asking the outermost one for its price. */
const Decorator = (VISUALIZATIONS.Decorator = (() => {
  const PRICE = { Coffee: 200, Milk: 50, Sugar: 10, Cream: 80 };
  const money = (c) => "$" + (c / 100).toFixed(2);
  return {
    colours: { active: "Answering now", done: "Has answered" },
    PRICE,
    money,
    fields: [
      {
        name: "extras",
        label: "Extras, in the order you add them",
        type: "text",
        hint: "Milk, Sugar and Cream. Repeats are fine.",
      },
    ],
    presets: [
      { label: "Milk and sugar", raw: { extras: "Milk Sugar" } },
      { label: "The same extra twice", raw: { extras: "Milk Milk Cream" } },
      { label: "Nothing added", raw: { extras: "" } },
    ],
    parseInput(raw) {
      const list = String(raw.extras ?? "")
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase());
      const odd = list.find((x) => !PRICE[x] || x === "Coffee");
      if (odd)
        return {
          ok: false,
          error: `There is no extra called ${odd.slice(0, 12)}. Use Milk, Sugar or Cream.`,
        };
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
      for (const x of extras) {
        layers.push(x);
        at = layers.length - 1;
        say(`Wrap it: ${code()}. The ${x} object holds the drink inside it, and is a drink itself.`);
      }
      const top = layers.length - 1;
      dir = "in";
      for (let i = top; i > 0; i--) {
        at = i;
        say(
          i === top
            ? `Call cost() on the outside. ${layers[i]} does not know the full price, so it asks the drink inside.`
            : `${layers[i]} asks the drink inside it.`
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
        totals[i] = totals[i - 1] + PRICE[layers[i]];
        say(`${layers[i]} adds ${money(PRICE[layers[i]])} and passes on ${money(totals[i])}.`);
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
