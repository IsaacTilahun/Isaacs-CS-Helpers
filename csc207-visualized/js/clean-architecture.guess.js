/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
CleanArchitecture.guess = (s, n) => {
  if (n.move?.[2] !== "call" || n.at === s.at) return null;
  const names = {
    View: "view",
    Controller: "controller",
    Interactor: "interactor",
    DAO: "file class",
    Presenter: "presenter",
    User: "User entity",
    ViewModel: "view model",
  };
  const right = names[n.at];
  if (!right) return null;
  const others = ["Interactor", "Presenter", "DAO", "Controller", "User"].filter((name) => name !== s.at);
  return {
    ask: `Who does the ${names[s.at]} call next?`,
    options: Live.choices(
      right,
      others.map((name) => names[name])
    ),
    right,
  };
};
