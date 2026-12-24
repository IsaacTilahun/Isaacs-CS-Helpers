/* fact(n) in MIPS assembly. Each step runs a small group of lines. */
const CallStack = (VISUALIZATIONS.CallStack = (() => {
  const good = [
    "main: li   $a0, N",
    "      jal  fact",
    "      # answer in $v0",
    "fact: addi $sp, $sp, -8",
    "      sw   $ra, 4($sp)",
    "      sw   $a0, 0($sp)",
    "      bne  $a0, $zero, more",
    "      li   $v0, 1",
    "      addi $sp, $sp, 8",
    "      jr   $ra",
    "more: addi $a0, $a0, -1",
    "      jal  fact",
    "      lw   $a0, 0($sp)",
    "      lw   $ra, 4($sp)",
    "      addi $sp, $sp, 8",
    "      mul  $v0, $a0, $v0",
    "      jr   $ra",
  ];
  const bad = good.map((l) => (/\$ra, 4/.test(l) ? "      # forgot this line" : l));
  const listing = ({ n, save }) => (save ? good : bad).map((l) => l.replace(", N", `, ${n}`));
  return {
    colours: {
      active: "Running, or just changed",
      done: "Waiting for a call to return",
      error: "The return address was lost",
    },
    listing,
    fields: [
      { name: "n", label: "n", type: "text", numeric: true, hint: "0 to 11." },
      {
        name: "save",
        label: "fact saves $ra",
        type: "select",
        options: [
          ["yes", "Yes"],
          ["no", "No"],
        ],
      },
    ],
    presets: [
      { label: "fact(3)", raw: { n: "3", save: "yes" } },
      { label: "fact(0)", raw: { n: "0", save: "yes" } },
      { label: "$ra not saved", raw: { n: "2", save: "no" } },
    ],
    parseInput(raw) {
      const n = Parse.whole(raw.n, { name: "n", lo: 0, hi: 11 });
      return n.error
        ? { ok: false, error: n.error }
        : { ok: true, input: { n: n.value, save: raw.save !== "no" } };
    },
    generateSteps({ n, save }) {
      const TOP = 100;
      const r = { a0: null, v0: null, ra: null, sp: TOP };
      const stack = []; // oldest first: {addr, ra, a0}
      let lines = [];
      let stuck = false;
      let wrote = [];
      const { steps, say } = Track(() => ({ code: listing({ n, save }), lines, r, stack, stuck, wrote, n }));
      const at = (from, to = from) => (lines = Array.from({ length: to - from + 1 }, (_, i) => from + i));
      const meaning =
        n > 1
          ? `fact(${n}) means ${
              n > 4
                ? `${n} \u00d7 ${n - 1} \u00d7 \u2026 \u00d7 1`
                : Array.from({ length: n }, (_, i) => n - i).join(" \u00d7 ")
            }.`
          : `fact(${n}) is 1.`;
      const name = (l) => (l === 3 ? "main" : `line ${l}`);
      say(
        `${meaning} It calls itself, but there is only one $a0 and one $ra, so each call saves its own copies on the stack.`
      );
      at(1);
      r.a0 = n;
      wrote = ["a0"];
      say(`Put the argument, ${n}, in $a0.`);
      at(2);
      r.ra = 3;
      wrote = ["ra"];
      say("jal jumps to fact and puts the place to come back to, line 3, in $ra.");
      while (true) {
        at(4, 6);
        r.sp -= 8;
        stack.push({ addr: r.sp, ra: save ? r.ra : null, a0: r.a0 });
        wrote = ["sp"];
        say(
          save
            ? `Make room on the stack and save $ra (line ${r.ra}) and $a0 (${r.a0}).`
            : `Make room on the stack and save $a0 (${r.a0}). Nobody saves $ra.`
        );
        if (r.a0 === 0) break;
        at(7, 7);
        wrote = [];
        say(`$a0 is ${r.a0}, not 0, so go to more.`);
        at(11, 12);
        r.a0--;
        r.ra = 13;
        wrote = ["a0", "ra"];
        say(
          `Call fact(${r.a0}). jal overwrites $ra with line 13${
            save ? ", but the old value is safe on the stack" : ", and the old value is gone"
          }.`
        );
      }
      at(7, 10);
      r.v0 = 1;
      stack.pop();
      r.sp += 8;
      wrote = ["v0", "sp"];
      say(`$a0 is 0, so the answer is 1. Give back the stack space and return to line ${r.ra}.`);
      while (r.ra !== 3) {
        const f = stack.at(-1);
        if (!f) {
          stuck = true;
          at(13, 17);
          wrote = [];
          say(
            "The stack is empty, but $ra still says line 13. fact returns to itself again and again, and never gets back to main."
          );
          return steps;
        }
        at(13, 14);
        r.a0 = f.a0;
        if (save) r.ra = f.ra;
        wrote = save ? ["a0", "ra"] : ["a0"];
        say(
          `Back in fact(${f.a0}). Load $a0 = ${f.a0}${
            save ? ` and $ra = line ${f.ra}` : ""
          } from its frame on the stack.`
        );
        at(15, 17);
        stack.pop();
        r.sp += 8;
        const before = r.v0;
        r.v0 = r.a0 * before;
        wrote = ["v0", "sp"];
        say(`Free the frame, multiply ${f.a0} \u00d7 ${before} = ${r.v0}, and return to ${name(r.ra)}.`);
      }
      at(3);
      wrote = [];
      say(`Back in main with ${r.v0} in $v0. $sp is ${TOP} again, exactly where it started.`);
      return steps;
    },
  };
})());
