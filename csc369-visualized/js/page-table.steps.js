/* Two-level page table walk with a four-entry LRU TLB. No DOM in this file. */
const PageTable = (VISUALIZATIONS.PageTable = (() => {
  const TLB_SIZE = 4;
  const DIRECTORY_FRAME = 1;

  const bin = (v, width) => v.toString(2).padStart(width, "0");
  const hex = (v) => "0x" + v.toString(16).toUpperCase().padStart(3, "0");

  /* What the process has in memory before the first access. */
  const initialMemory = () => {
    const empty = () => Array(8).fill(null);
    const directory = empty();
    const tables = {};
    const map = (dir, frame, pages) => {
      directory[dir] = frame;
      tables[dir] = empty();
      for (const [index, f] of pages) tables[dir][index] = f;
    };
    map(0, 2, [
      [0, 8],
      [1, 9],
      [2, 14],
      [5, 11],
    ]);
    map(1, 3, [
      [2, 17],
      [3, 6],
      [7, 21],
    ]);
    map(4, 4, [[0, 12]]);
    const used = new Set([0, DIRECTORY_FRAME, 2, 3, 4, 8, 9, 14, 11, 17, 6, 21, 12]);
    const free = Array.from({ length: 128 }, (_, f) => f).filter((f) => !used.has(f));
    return { directory, tables, free };
  };

  const split = (addr) => ({ dir: addr >> 9, index: (addr >> 6) & 7, offset: addr & 63, vpn: addr >> 6 });

  const parseInput = (raw) => {
    const parts = String(raw.addresses || "")
      .split(/[\s,]+/)
      .filter(Boolean);
    if (!parts.length) return { ok: false, error: "Enter at least one address, for example 0x0A7." };
    if (parts.length > 200) return { ok: false, error: Parse.over(parts.length, 200, "addresses") };
    const addresses = [];
    for (const p of parts) {
      if (!/^(0x[0-9a-f]+|\d+)$/i.test(p))
        return {
          ok: false,
          error: `"${p.slice(0, 12)}" is not a number. Use hex like 0x0A7 or decimal like 167.`,
        };
      const v = Number(p);
      if (v > 4095)
        return { ok: false, error: `${p} does not fit in 12 bits. The largest address is 0xFFF (4095).` };
      addresses.push(v);
    }
    return { ok: true, input: { addresses } };
  };

  const generateSteps = ({ addresses }) => {
    const { directory, tables, free } = initialMemory();
    const tlb = [];
    const results = [];
    const counts = { hits: 0, misses: 0, faults: 0, tableReads: 0 };
    const steps = [];
    let now = 0;
    let current = null;
    let frame = null;
    let slot = null;

    const push = (phase, codeLine, caption) =>
      steps.push({
        caption,
        codeLine,
        state: {
          phase,
          addresses: addresses.slice(),
          results: results.slice(),
          now,
          address: current === null ? null : { value: addresses[now], ...current },
          tlb: tlb.map((e) => ({ ...e })),
          slot,
          directory: directory.slice(),
          table: current && tables[current.dir] ? tables[current.dir].slice() : null,
          frame,
          counts: { ...counts },
        },
      });

    push(
      "start",
      undefined,
      `The process will access ${
        addresses.length === 1 ? "one address" : addresses.length + " addresses"
      }. The TLB is empty and a few pages are already in memory.`
    );

    addresses.forEach((addr, i) => {
      now = i;
      current = split(addr);
      frame = null;
      slot = null;
      const { dir, index, offset, vpn } = current;
      const page = bin(vpn, 6);
      push(
        "split",
        1,
        `Split ${hex(
          addr
        )} into directory index ${dir}, table index ${index} and offset ${offset}. The first two together are the page number, ${page}.`
      );

      const found = tlb.findIndex((e) => e.vpn === vpn);
      if (found >= 0) {
        slot = found;
        frame = tlb[found].frame;
        tlb[found].last = i + 1;
        counts.hits++;
        results.push("hit");
        push(
          "tlb-hit",
          3,
          `TLB hit. Page ${page} is cached and lives in frame ${frame}, so the page tables are not read at all.`
        );
      } else {
        counts.misses++;
        results.push("miss");
        push(
          "tlb-miss",
          4,
          `TLB miss. Page ${page} is not cached, so the hardware has to walk the page tables.`
        );

        const readDirectory = (again) => {
          counts.tableReads++;
          const ok = directory[dir] !== null;
          push(
            ok ? "dir" : "dir-fault",
            5,
            ok
              ? `${
                  again ? "On the restarted walk, d" : "D"
                }irectory entry ${dir} is valid. It says this page table is stored in frame ${
                  directory[dir]
                }.`
              : `Page fault. Directory entry ${dir} is not valid, so there is no page table for this part of the address space.`
          );
          return ok;
        };
        const readTable = () => {
          counts.tableReads++;
          const ok = tables[dir][index] !== null;
          if (ok) frame = tables[dir][index];
          push(
            ok ? "table" : "table-fault",
            ok ? 7 : 6,
            ok
              ? `Table entry ${index} is valid. Page ${page} is in frame ${frame}.`
              : `Page fault. The page table exists, but entry ${index} is not valid, so this page is not in memory.`
          );
          return ok;
        };
        const load = (viaDirectory) => {
          counts.faults++;
          results[i] = "fault";
          let made = "";
          if (viaDirectory) {
            directory[dir] = free.shift();
            tables[dir] = Array(8).fill(null);
            made = `builds a page table in frame ${directory[dir]}, `;
          }
          tables[dir][index] = free.shift();
          push(
            "load",
            viaDirectory ? 5 : 6,
            `The operating system ${made}loads the page into frame ${tables[dir][index]}, marks the entry valid, and restarts the access.`
          );
        };

        if (!readDirectory(false)) {
          load(true);
          readDirectory(true);
          readTable();
        } else if (!readTable()) {
          load(false);
          readDirectory(true);
          readTable();
        }

        const entry = { vpn, frame, last: i + 1 };
        if (tlb.length < TLB_SIZE) {
          slot = tlb.push(entry) - 1;
          push(
            "fill",
            8,
            `Store the translation in an empty TLB slot, so the next access to page ${page} can skip the walk.`
          );
        } else {
          slot = tlb.reduce((best, e, j) => (e.last < tlb[best].last ? j : best), 0);
          const out = tlb[slot];
          tlb[slot] = entry;
          push(
            "fill",
            8,
            `The TLB is full. Page ${bin(out.vpn, 6)} was used least recently (access ${
              out.last
            }), so its slot goes to page ${page}.`
          );
        }
      }
      const physical = frame * 64 + offset;
      push(
        "physical",
        9,
        `Put frame ${frame} in front of the unchanged offset ${offset}. Virtual ${hex(
          addr
        )} is physical ${hex(physical)}.`
      );
    });

    const n = addresses.length;
    push(
      "end",
      undefined,
      `Done: ${counts.hits} of ${n} hit the TLB, ${counts.misses} missed, and ${
        counts.faults
      } of those misses ${counts.faults === 1 ? "was a page fault" : "were page faults"}. The walks cost ${
        counts.tableReads
      } extra memory reads.`
    );
    return steps;
  };

  return {
    colours: {
      active: "Being read or written now",
      done: "Used by this translation",
      error: "Not valid: page fault",
    },
    pseudocode: [
      "split address: dir, index, offset",
      "if page is in the TLB:",
      "  frame = TLB[page]",
      "else:",
      "  if directory[dir] not valid: page fault",
      "  if table[index] not valid: page fault",
      "  frame = table[index]",
      "  TLB[page] = frame, evict LRU if full",
      "physical = frame followed by offset",
    ],
    fields: [
      {
        name: "addresses",
        label: "Virtual addresses",
        type: "lines",
        rows: 3,
        hint: "From 0x000 to 0xFFF. Hex or decimal, separated by spaces or commas.",
      },
    ],
    presets: [
      { label: "A bit of everything", raw: { addresses: "0x0A7 0x0B0 0x2C4 0x0A7 0x948 0x950" } },
      { label: "Staying on one page", raw: { addresses: "0x280 0x284 0x288 0x28C" } },
      {
        label: "Five pages, four TLB slots",
        raw: { addresses: "0x004 0x044 0x084 0x144 0x284 0x008 0x048 0x088 0x148 0x288" },
      },
      { label: "No page table yet", raw: { addresses: "0xE00 0xE40 0xE04" } },
    ],
    parseInput,
    generateSteps,
    split,
    initialMemory,
    bin,
    hex,
  };
})());
