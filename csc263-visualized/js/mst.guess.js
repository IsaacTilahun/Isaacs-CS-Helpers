/* What to ask before a step, and a random example for the quiz. See kit/guess.js. */
Mst.guess = (s, n) => {
  if (n.algo === "kruskal") {
    if (!n.look || n.look === s.look) return null;
    const { u, v, w, s: verdict } = n.order.find((edge) => edge.id === n.look);
    return {
      ask: `The next cheapest edge is ${u}-${v}, at ${w}. Take it?`,
      options: ["Take it", "Skip it: it would close a cycle"],
      right: verdict === "in" ? "Take it" : "Skip it: it would close a cycle",
    };
  }
  if (!n.look || n.look === s.look || s.crossing.length < 2) {
    if (n.crossing.length > 1 && !s.crossing.length) {
      const name = ({ u, v }) => `${u}-${v}`;
      const edges = n.crossing.map((id) => n.order.find((edge) => edge.id === id)).sort((a, b) => a.w - b.w);
      if (edges[0].w === edges[1].w) return null;
      return {
        ask: "Which edge does Prim take next?",
        options: Live.choices(name(edges[0]), edges.slice(1).map(name)),
        right: name(edges[0]),
      };
    }
  }
  return null;
};
Mst.random = () => {
  const weights = Live.distinct(8, 1, 12);
  const links = ["A-B", "A-C", "B-C", "B-D", "C-E", "D-E", "D-F", "E-F"];
  return {
    edges: links.map((link, i) => `${link} ${weights[i]}`).join(", "),
    algo: Live.one(["kruskal", "prim"]),
  };
};
