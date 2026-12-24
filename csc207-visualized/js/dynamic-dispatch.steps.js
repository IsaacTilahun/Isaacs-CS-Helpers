/* Which version of a method runs: checked by the compiler, chosen at run time. */
const DynamicDispatch = (VISUALIZATIONS.DynamicDispatch = (() => {
  // From the top of the hierarchy down.
  const CLASSES = [
    { name: "Animal", parent: null, methods: { speak: "\u2026", eat: "munch" } },
    { name: "Dog", parent: "Animal", methods: { speak: "Woof", fetch: "got it" } },
    { name: "Puppy", parent: "Dog", methods: { eat: "nibble" } },
  ];
  const names = CLASSES.map((c) => [c.name, c.name]);
  const get = (n) => CLASSES.find((c) => c.name === n);
  const chain = (n) => (n ? [n, ...chain(get(n).parent)] : []);
  return {
    colours: {
      active: "The call and the method it finds",
      done: "Checked, and it has the method",
      error: "Not allowed",
    },
    CLASSES,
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
        options: ["speak", "eat", "fetch"].map((m) => [m, `${m}()`]),
      },
    ],
    presets: [
      { label: "The object decides", raw: { type: "Animal", made: "Dog", method: "speak" } },
      { label: "Inherited", raw: { type: "Animal", made: "Puppy", method: "speak" } },
      { label: "Not allowed to call", raw: { type: "Animal", made: "Dog", method: "fetch" } },
      { label: "Wrong object", raw: { type: "Dog", made: "Animal", method: "speak" } },
    ],
    parseInput: (raw) =>
      get(raw.type) && get(raw.made) && ["speak", "eat", "fetch"].includes(raw.method)
        ? { ok: true, input: raw }
        : { ok: false, error: "Pick two classes and a method." },
    generateSteps({ type, made, method }) {
      let at = null;
      let phase = "start";
      let error = false;
      let found = null;
      const { steps, say } = Track(() => ({ type, made, method, at, phase, error, found }));
      const fail = (t) => {
        error = true;
        say(t);
        return steps;
      };
      say(`The variable has type ${type}. The object is a ${made}. Which ${method}() runs?`);
      phase = "compile";
      at = made;
      if (!chain(made).includes(type))
        return fail(
          `First, is a ${made} a kind of ${type}? No, so this line does not compile. Nothing runs.`
        );
      for (const c of chain(type)) {
        at = c;
        if (get(c).methods[method]) {
          found = c;
          break;
        }
        say(`The compiler only looks at the variable's type. ${c} has no ${method}() of its own.`);
      }
      if (!found)
        return fail(
          `Nothing from ${type} upwards has ${method}(), so this does not compile, even though the object is a ${made}.`
        );
      say(
        `The compiler looks at the variable's type: ${type} ${found === type ? "has" : `gets`} ${method}()${
          found === type ? "" : ` from ${found}`
        }. The call is allowed.`
      );
      phase = "run";
      found = null;
      for (const c of chain(made)) {
        at = c;
        if (get(c).methods[method]) {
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
        }${found} has ${method}(), so this one runs: "${get(found).methods[method]}".`
      );
      return steps;
    },
  };
})());
