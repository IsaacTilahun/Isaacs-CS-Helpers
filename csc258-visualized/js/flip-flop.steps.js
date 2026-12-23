/* A D latch and a D flip-flop given the same clock and the same input.
   Time runs from 0 to 12. D may change at whole numbers, the clock halfway. */
const FlipFlop = (VISUALIZATIONS.FlipFlop = (() => {
  const LENGTH = 12, EDGES = [1.5, 3.5, 5.5, 7.5, 9.5, 11.5];
  return {
    id: "flip-flop",
    LENGTH,
    fields: [{ name: "d", label: "The input D over time", type: "text", hint: "12 digits, each 0 or 1." }],
    presets: [
      { label: "A slow input", raw: { d: "001111100000" } },
      { label: "A blip while the clock is high", raw: { d: "000100000000" } },
      { label: "A blip while the clock is low", raw: { d: "000010000100" } },
      { label: "A busy input", raw: { d: "010110100110" } },
    ],
    parseInput(raw) {
      const d = String(raw.d ?? "").replace(/\s/g, "");
      return /^[01]{12}$/.test(d) ? { ok: true, input: { d: [...d].map(Number) } } : { ok: false, error: "Enter exactly 12 digits, each 0 or 1." };
    },
    generateSteps({ d }) {
      const line = { clock: [[0, 0]], D: [[0, d[0]]], latch: [[0, 0]], flop: [[0, 0]] };
      const v = { clock: 0, D: d[0], latch: 0, flop: 0 };
      let time = 0, hot = [];
      const { steps, say } = Track(() => ({ line, v, time, hot }));
      say("Both circuits get the same clock and the same input D. Watch when each output changes.");
      const set = (name, x) => { if (v[name] !== x) { v[name] = x; line[name].push([time, x]); hot.push(name); } };
      const events = [...EDGES.map((t) => [t, "clock"]), ...d.map((x, t) => [t, "D"]).filter(([t]) => t && d[t] !== d[t - 1])].sort((a, b) => a[0] - b[0]);
      for (const [t, what] of events) {
        time = t;
        hot = [what];
        if (what === "clock") {
          v.clock = 1 - v.clock;
          line.clock.push([t, v.clock]);
          if (v.clock) {
            set("latch", v.D);
            set("flop", v.D);
            say(`The clock rises. The flip-flop takes a snapshot of D: ${v.D}. The latch opens and shows ${v.D} too.`);
          } else say(`The clock falls. The latch closes and holds ${v.latch}. The flip-flop does nothing.`);
        } else {
          v.D = d[t];
          line.D.push([t, v.D]);
          if (v.clock) {
            set("latch", v.D);
            say(`D becomes ${v.D} while the clock is high. The latch follows at once. The flip-flop ignores it.`);
          } else say(`D becomes ${v.D} while the clock is low. Neither output changes.`);
        }
      }
      time = LENGTH;
      hot = [];
      const [l, f] = [line.latch.length - 1, line.flop.length - 1];
      say(`The latch changed ${l} time${l === 1 ? "" : "s"} and the flip-flop ${f}. The flip-flop only ever changes when the clock rises.`);
      return steps;
    },
  };
})());
