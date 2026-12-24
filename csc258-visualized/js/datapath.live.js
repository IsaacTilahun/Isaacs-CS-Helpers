/* What you can press, click and drag in this topic. Options: kit/controls.js and kit/pointer.js. */
Datapath.live = (() => {
  const MORE = ["addi $t3, $t0, 5", "sub $t4, $t3, $t1", "sw $t4, 8($zero)", "lw $t5, 8($zero)"];
  return {
    tip: "Type any instruction and run it. Then change the numbers in the registers.",
    types: [{ field: "regs", label: "Registers", size: 9, then: "start" }],
    box: {
      label: "Instruction",
      value: MORE[0],
      size: 13,
      next: (raw) => MORE[Live.rows(raw.program).length % MORE.length],
    },
    buttons: [
      {
        t: "Run it next",
        then: "new",
        do: (raw, { x }) =>
          x
            ? { ...raw, program: `${raw.program}\n${x}` }
            : "Type an instruction first, such as add $t0, $t1, $t2.",
      },
      { t: "Run only this", then: "start", do: (raw, { x }) => ({ ...raw, program: x }) },
    ],
  };
})();
