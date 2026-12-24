/* A D latch and a D flip-flop given the same clock and the same input.
   D may change at whole numbers, the clock halfway between them. */
const FlipFlop = (VISUALIZATIONS.FlipFlop = (() => {
  return {
    colours: { active: "Changed at this moment" },
    fields: [
      { name: "d", label: "The input D over time", type: "text", hint: "Digits, each 0 or 1. At least 4." },
    ],
    presets: [
      { label: "A blip while the clock is high", raw: { d: "000100000000" } },
      { label: "A slow input", raw: { d: "001111100000" } },
      { label: "A blip while the clock is low", raw: { d: "000010000100" } },
      { label: "A busy input", raw: { d: "010110100110" } },
    ],
    parseInput(raw) {
      const d = String(raw.d ?? "").replace(/\s/g, "");
      if (!/^[01]{4,}$/.test(d)) return { ok: false, error: "Enter at least 4 digits, each 0 or 1." };
      return d.length > 100
        ? { ok: false, error: Parse.over(d.length, 100, "digits") }
        : { ok: true, input: { d: [...d].map(Number) } };
    },
    generateSteps({ d }) {
      const LENGTH = d.length;
      const EDGES = d.map((_, i) => i + 0.5).filter((_, i) => i % 2);
      const line = { clock: [[0, 0]], D: [[0, d[0]]], latch: [[0, 0]], flop: [[0, 0]] };
      const v = { clock: 0, D: d[0], latch: 0, flop: 0 };
      let time = 0;
      let hot = [];
      const { steps, say } = Track(() => ({ line, v, time, hot, length: LENGTH, d, edges: EDGES }));
      say("Both circuits get the same clock and the same input D. Watch when each output changes.");
      const set = (name, x) => {
        if (v[name] !== x) {
          v[name] = x;
          line[name].push([time, x]);
          hot.push(name);
        }
      };
      const events = [
        ...EDGES.map((t) => [t, "clock"]),
        ...d.map((x, t) => [t, "D"]).filter(([t]) => t && d[t] !== d[t - 1]),
      ].sort((a, b) => a[0] - b[0]);
      for (const [t, what] of events) {
        time = t;
        hot = [what];
        if (what === "clock") {
          v.clock = 1 - v.clock;
          line.clock.push([t, v.clock]);
          if (v.clock) {
            set("latch", v.D);
            set("flop", v.D);
            say(
              `The clock rises. The flip-flop takes a snapshot of D: ${v.D}. The latch opens and shows ${v.D} too.`
            );
          } else say(`The clock falls. The latch closes and holds ${v.latch}. The flip-flop does nothing.`);
        } else {
          v.D = d[t];
          line.D.push([t, v.D]);
          if (v.clock) {
            set("latch", v.D);
            say(
              `D becomes ${v.D} while the clock is high. The latch follows at once. The flip-flop ignores it.`
            );
          } else say(`D becomes ${v.D} while the clock is low. Neither output changes.`);
        }
      }
      time = LENGTH;
      hot = [];
      const [l, f] = [line.latch.length - 1, line.flop.length - 1];
      say(
        `The latch changed ${l} time${
          l === 1 ? "" : "s"
        } and the flip-flop ${f}. The flip-flop only ever changes when the clock rises.`
      );
      return steps;
    },
  };
})());
