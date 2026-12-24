/* Three tables in a row, with a line from each foreign key to its row. */
ForeignKeys.view = (s) => {
  const COL = {
    author: { x: 2, w: 170, title: "author", head: ["id", "name"], at: [20, 60] },
    book: { x: 270, w: 210, title: "book", head: ["id", "title", "author_id"], at: [20, 60, 130] },
    review: { x: 580, w: 210, title: "review", head: ["id", "stars", "book_id"], at: [20, 70, 130] },
  };
  const H = 44;
  const y0 = 62;
  const ids = { author: [1, 2, 3], book: [10, 11, 12], review: [100, 101] };
  const y = (t, id) => y0 + ids[t].indexOf(id) * (H + 8);
  let e = "";
  let g = "";
  for (const [t, c] of Object.entries(COL)) {
    g += Draw.text({ x: c.x, y: 12, t: c.title, cls: "big" });
    c.head.forEach((h, i) => (g += Draw.text({ x: c.x + c.at[i] - 10, y: 44, t: h, cls: "small dim" })));
    for (const r of s.db[t]) {
      const tone = s.marks[`${t}:${r[0]}`] || "";
      const yy = y(t, r[0]);
      g += `<g data-k="${t}${r[0]}" class="cell${tone ? " t-" + tone : ""}" style="transform:translate(${
        c.x
      }px,${yy}px)"><rect width="${c.w}" height="${H}"/>${r
        .map((v, i) => `<text x="${c.at[i] - 10}" y="${H / 2}" dy=".35em">${Draw.esc(v ?? "NULL")}</text>`)
        .join("")}</g>`;
      const up = t === "book" ? "author" : t === "review" ? "book" : null;
      if (up && r[2] !== null && s.db[up].some((p) => p[0] === r[2]))
        e += Draw.edge({
          k: `e${t}${r[0]}`,
          x1: c.x,
          y1: yy + H / 2,
          x2: COL[up].x + COL[up].w + 2,
          y2: y(up, r[2]) + H / 2,
          arrow: true,
          tone: Draw.tone({ active: tone === "active", error: tone === "error" }),
        });
    }
  }
  return Draw.pic(794, y0 + 3 * (H + 8), e + g, "Tables linked by foreign keys", 0.8);
};
