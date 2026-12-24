/* What you can press, click and drag in this topic. Options: kit/player.js. */
Datapath.live = (() => {
  const MORE = ["add $t0, $t1, $t2", "sw $t0, 8($zero)", "lw $t3, 8($zero)", "beq $t3, $t0, 1"];
  return {
    box: { label: "Instruction", value: MORE[0], size: 13, next: (raw) => MORE[Live.rows(raw.program).length % MORE.length] },
    buttons: [
      { t: "Run it next", then: "new", do: (raw, { x }) => (x ? { ...raw, program: `${raw.program}\n${x}` } : "Type an instruction, such as add $t0, $t1, $t2.") },
      { t: "Run only this", then: "start", do: (raw, { x }) => ({ ...raw, program: x }) },
    ],
  };
})();
