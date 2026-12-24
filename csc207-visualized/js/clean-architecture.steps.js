/* One sign-up request through four layers, with the class dependencies. No DOM. */
const CleanArchitecture = (VISUALIZATIONS.CleanArchitecture = (() => {
  // Layers from the outside in. An interface has no control flow of its own.
  const LAYERS = ["Frameworks and drivers", "Interface adapters", "Use cases", "Entities"];
  const CLASSES = {
    View: { layer: 0, row: 1, name: ["SignupView"] },
    DAO: { layer: 0, row: 3, name: ["FileUser", "DataAccess"] },
    Controller: { layer: 1, row: 0, name: ["Signup", "Controller"] },
    ViewModel: { layer: 1, row: 1, name: ["Signup", "ViewModel"] },
    Presenter: { layer: 1, row: 2, name: ["Signup", "Presenter"] },
    InputBoundary: { layer: 2, row: 0, name: ["SignupInput", "Boundary"], iface: true },
    Interactor: { layer: 2, row: 1, name: ["Signup", "Interactor"] },
    OutputBoundary: { layer: 2, row: 2, name: ["SignupOutput", "Boundary"], iface: true },
    DataAccess: { layer: 2, row: 3, name: ["UserData", "Access"], iface: true },
    User: { layer: 3, row: 1, name: ["User"] },
  };
  // "uses" means the class mentions the other one. "implements" is how outer classes plug in.
  const DEPENDENCIES = [
    ["View", "Controller", "uses"],
    ["View", "ViewModel", "uses"],
    ["Controller", "InputBoundary", "uses"],
    ["Interactor", "InputBoundary", "implements"],
    ["Interactor", "OutputBoundary", "uses"],
    ["Interactor", "DataAccess", "uses"],
    ["Interactor", "User", "uses"],
    ["Presenter", "OutputBoundary", "implements"],
    ["Presenter", "ViewModel", "uses"],
    ["DAO", "DataAccess", "implements"],
    ["DAO", "User", "uses"],
  ];

  const parseInput = (raw) => {
    const username = String(raw.username ?? "").trim();
    const password = String(raw.password ?? "");
    const repeat = String(raw.repeat ?? "");
    if (!/^[a-z0-9]{1,20}$/i.test(username))
      return { ok: false, error: "The username must be 1 to 20 letters or digits." };
    if (!password || password.length > 64 || repeat.length > 64)
      return { ok: false, error: "Enter a made-up password of 1 to 64 characters." };
    const existing = String(raw.existing ?? "")
      .split(/[\s,]+/)
      .filter(Boolean);
    if (existing.length > 200)
      return { ok: false, error: Parse.over(existing.length, 200, "existing users") };
    if (existing.some((u) => !/^[a-z0-9]{1,20}$/i.test(u)))
      return {
        ok: false,
        error: "Existing usernames must be 1 to 20 letters or digits, separated by commas.",
      };
    const show = raw.show === "names" ? "names" : "calls";
    return { ok: true, input: { username, password, repeat, existing: [...new Set(existing)], show } };
  };

  const generateSteps = ({ username, password, repeat, existing, show }) => {
    const steps = [];
    const users = existing.slice();
    const trail = [];
    let screen = "Sign up form";
    let at = "View";
    /* go moves control along one arrow. via names the interface the caller knows. */
    const push = (codeLine, caption, more = {}) =>
      steps.push({
        caption,
        codeLine,
        state: {
          show,
          at,
          move: null,
          via: null,
          trail: trail.map((t) => t.slice()),
          users: users.slice(),
          screen,
          outcome: null,
          ...more,
        },
      });
    const go = (to, kind, codeLine, caption, more = {}) => {
      const move = [at, to, kind];
      at = to;
      push(codeLine, caption, { move, ...more });
      trail.push(move);
    };

    push(
      1,
      `Someone fills in the form with the username ${username} and presses Sign up. The view is running.`
    );
    go(
      "Controller",
      "call",
      1,
      "The view hands the raw form values to the controller. It does not check them or decide anything."
    );
    go(
      "Interactor",
      "call",
      2,
      "The controller packs the values into input data and calls execute. It knows only the input boundary, an interface that the interactor implements.",
      { via: "InputBoundary" }
    );

    let failure = null;
    go(
      "DAO",
      "call",
      4,
      `The interactor asks whether ${username} exists. It calls the data access interface, and the file class behind it does the work.`,
      { via: "DataAccess" }
    );
    const taken = users.includes(username);
    go(
      "Interactor",
      "return",
      4,
      taken
        ? `The answer is yes. ${username} is already taken.`
        : `The answer is no, so the name ${username} is free.`
    );
    if (taken) failure = `${username} already exists.`;
    else {
      const differ = password !== repeat;
      push(
        5,
        differ
          ? "The interactor compares the two passwords. They differ, so the sign-up cannot go ahead."
          : "The interactor compares the two passwords. They match."
      );
      if (differ) failure = "Passwords do not match.";
    }
    if (failure) {
      go(
        "Presenter",
        "call",
        taken ? 4 : 5,
        "The interactor reports the failure through the output boundary. The presenter implements it, so control moves outward.",
        { via: "OutputBoundary" }
      );
    } else {
      go(
        "User",
        "call",
        6,
        `The interactor creates a User entity for ${username}. The entity knows nothing about forms, files or screens.`
      );
      go("Interactor", "return", 6, "The new User comes back to the interactor.");
      users.push(username);
      go(
        "DAO",
        "call",
        7,
        `The interactor saves the user through the same interface. The file now contains ${
          users.length
        } user${users.length === 1 ? "" : "s"}.`,
        { via: "DataAccess", saved: username }
      );
      go("Interactor", "return", 7, "The save is done, and control returns to the interactor.");
      go(
        "Presenter",
        "call",
        8,
        "The interactor reports success through the output boundary. It never mentions the presenter by name, although that is what runs.",
        { via: "OutputBoundary" }
      );
    }
    const message = failure ?? `Welcome, ${username}.`;
    go(
      "ViewModel",
      "call",
      10,
      `The presenter turns the result into text for people to read, "${message}", and stores it in the view model.`
    );
    screen = message;
    go(
      "View",
      "notify",
      11,
      `The view model announces that it changed, and the view redraws itself to show the message.`,
      { outcome: failure ? "failure" : "success" }
    );
    return steps;
  };

  const base = {
    username: "mei",
    password: "maple7",
    repeat: "maple7",
    existing: "sam, lena",
    show: "calls",
  };
  return {
    colours: { active: "Running now", done: "Already travelled", error: "Sign-up refused" },
    pseudocode: [
      "view: on click, controller.execute(form)",
      "controller: inputBoundary.execute(data)",
      "interactor.execute(data):",
      "  if users.exists(name): fail(...)",
      "  if passwords differ: fail(...)",
      "  user = new User(name, password)",
      "  users.save(user)",
      "  output.success(user.name)",
      "presenter.success / fail:",
      "  viewModel.setMessage(text)",
      "view: redraw when the view model changes",
    ],
    fields: [
      {
        name: "show",
        label: "Arrows show",
        type: "select",
        options: [
          ["calls", "who calls whom"],
          ["names", "who mentions whom"],
        ],
      },
      { name: "username", label: "Username", type: "text" },
      {
        name: "password",
        label: "Password",
        type: "text",
        hint: "Make one up. It is shown as text and never leaves this page.",
      },
      { name: "repeat", label: "Repeat password", type: "text" },
      { name: "existing", label: "Existing users", type: "text", hint: "Separated by commas." },
    ],
    presets: [
      { label: "Successful sign-up", raw: base },
      { label: "Same sign-up, who mentions whom", raw: { ...base, show: "names" } },
      { label: "Name already taken", raw: { ...base, username: "lena" } },
      { label: "Passwords differ", raw: { ...base, repeat: "maple8" } },
    ],
    parseInput,
    generateSteps,
    LAYERS,
    CLASSES,
    DEPENDENCIES,
  };
})());
