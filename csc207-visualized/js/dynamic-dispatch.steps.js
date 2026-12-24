/* Which version of a method runs: checked by the compiler, chosen at run time. */
const DynamicDispatch = (VISUALIZATIONS.DynamicDispatch = (() => {
  // From the top of the hierarchy down.
  const CLASSES = [
    { name: "Animal", parent: null },
    { name: "Dog", parent: "Animal" },
    { name: "Puppy", parent: "Dog" },
  ];
  const an = (name) => `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name}`;
  const METHODS = ["speak", "eat", "fetch"];
  const USUAL = "Animal.speak Animal.eat Dog.speak Dog.fetch Puppy.eat";
  const names = CLASSES.map((c) => [c.name, c.name]);
  const get = (n) => CLASSES.find((c) => c.name === n);
  const chain = (n) => (n ? [n, ...chain(get(n).parent)] : []);
  return {
    colours: {
      active: "The call and the method it finds",
      done: "Where the compiler finds the method",
      error: "Not allowed",
    },
    CLASSES,
    METHODS,
    chain,
    fields: [
      { name: "type", label: "Type of the variable", type: "select", options: names },
      {
        name: "made",
        label: "Object it refers to",
        type: "select",
        options: names.map(([n]) => [n, `new ${n}()`]),
      },
      {
        name: "method",
        label: "Method called",
        type: "select",
        options: METHODS.map((m) => [m, `${m}()`]),
      },
      {
        name: "has",
        label: "Which class writes which method",
        type: "text",
        hint: "Like Animal.speak Dog.fetch. Clicking a method in the drawing does the same.",
      },
    ],
    presets: [
      { label: "The object decides", raw: { type: "Animal", made: "Dog", method: "speak", has: USUAL } },
      { label: "Inherited", raw: { type: "Animal", made: "Puppy", method: "speak", has: USUAL } },
      { label: "Not allowed to call", raw: { type: "Animal", made: "Dog", method: "fetch", has: USUAL } },
      { label: "Wrong object", raw: { type: "Dog", made: "Animal", method: "speak", has: USUAL } },
    ],
    parseInput(raw) {
      if (!get(raw.type) || !get(raw.made) || !METHODS.includes(raw.method))
        return { ok: false, error: "Pick two classes and a method." };
      const has = String(raw.has ?? "")
        .split(/[\s,]+/)
        .filter(Boolean);
      const odd = has.find((entry) => {
        const [c, m, ...rest] = entry.split(".");
        return rest.length || !get(c) || !METHODS.includes(m);
      });
      if (odd)
        return {
          ok: false,
          error: `"${odd.slice(
            0,
            20
          )}" should be a class and a method, like Dog.speak. The methods are ${METHODS.join(", ")}.`,
        };
      const { type, made, method } = raw;
      return { ok: true, input: { type, made, method, has: [...new Set(has)] } };
    },
    generateSteps({ type, made, method, has }) {
      const writes = (c) => has.includes(`${c}.${method}`);
      let at = null;
      let phase = "start";
      let error = false;
      let found = null;
      const { steps, say } = Track(() => ({ type, made, method, has, at, phase, error, found }));
      const fail = (t) => {
        error = true;
        say(t);
        return steps;
      };
      say(`The variable has type ${type}. The object is ${an(made)}. Which ${method}() runs?`);
      phase = "compile";
      at = made;
      if (!chain(made).includes(type))
        return fail(
          `First, is ${an(made)} a kind of ${type}? No, so this line does not compile. Nothing runs.`
        );
      if (!chain(type).some(writes)) {
        at = type;
        const above = chain(type).length > 1 ? ", or anything above it," : "";
        return fail(
          `The compiler looks only at the variable's type. ${type}${above} has no ${method}(), so this does not compile${
            type === made ? "" : `, even though the object is ${an(made)}`
          }.`
        );
      }
      for (const c of chain(type)) {
        at = c;
        if (writes(c)) {
          found = c;
          break;
        }
        say(`The compiler only looks at the variable's type. ${c} has no ${method}() of its own.`);
      }
      say(
        `The compiler looks at the variable's type: ${type} ${found === type ? "has" : `gets`} ${method}()${
          found === type ? "" : ` from ${found}`
        }. The call is allowed.`
      );
      phase = "run";
      found = null;
      for (const c of chain(made)) {
        at = c;
        if (writes(c)) {
          found = c;
          break;
        }
        say(
          `At run time, start at the object's own class. ${c} has no ${method}() of its own, so look one level up.`
        );
      }
      say(
        `${
          found === made ? "At run time, start at the object's own class. " : ""
        }${found} has ${method}(), so ${found}'s version is the one that runs.`
      );
      return steps;
    },
  };
})());
