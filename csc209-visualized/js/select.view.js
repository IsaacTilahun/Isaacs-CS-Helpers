/* One row per descriptor: is it in the set, did it stay in the set. */
Select.view = (s) => {
  const X = [2, 90, 260, 400];
  const [R, h] = s.most > 7 ? [36, 30] : [50, 40];
  const all = [...s.fds];
  let g = ["Descriptor", "Who", "Asked about", "Ready"]
    .map((t, i) => Draw.text({ x: X[i], y: 10, t, cls: "dim" }))
    .join("");
  all.forEach((f, i) => {
    const y = 28 + i * R;
    const hot = f.fd === s.hot;
    const late = s.missed.includes(f.fd) && (s.phase === "stuck" || s.phase === "end");
    g += Draw.cell({
      k: "fd" + f.fd,
      x: X[0],
      y,
      w: 60,
      h,
      t: f.fd,
      tone: Draw.tone({ active: hot, error: late }),
    });
    g += Draw.text({ k: "who" + f.fd, x: X[1], y: y + h / 2, t: f.who, cls: "big" });
    g += Draw.cell({
      k: "w" + f.fd,
      x: X[2],
      y,
      w: 80,
      h,
      t: s.watch.includes(f.fd) ? "yes" : "",
      tone: s.watch.includes(f.fd) ? "done" : "",
      cls: s.watch.includes(f.fd) ? "" : "loose",
    });
    g += Draw.cell({
      k: "r" + f.fd,
      x: X[3],
      y,
      w: 80,
      h,
      t: s.ready.includes(f.fd) ? "yes" : late ? "missed" : "",
      tone: Draw.tone({ active: s.ready.includes(f.fd), error: late }),
      cls: s.ready.includes(f.fd) ? "" : "loose",
    });
  });
  return Draw.pic(490, 28 + Math.max(3, all.length) * R, g, "Descriptors watched by select");
};
