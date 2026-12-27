// Last-Line Deduper: keep each distinct line at its last occurrence,
// in the order of those last occurrences, byte-exactly.
//
// One backward walk over the raw bytes. Walking from the end, the first
// time a line is met is its last occurrence, so a line is kept exactly
// when it is not already in the table of lines met so far. Kept lines
// are compacted into the suffix of the same buffer, so the answer is
// the tail of the buffer when the walk reaches the start; no second
// pass and no output copy are needed. A kept line's table entry points
// at its compacted copy, which later compaction never overwrites
// (it only writes before the kept suffix), so comparisons stay valid.
//
// The table is open addressing with linear probing. Each slot holds a
// 32-bit hash of the whole line and the offset of the kept copy, side
// by side in one Int32Array so a probe touches one cache line. A hash
// match is always verified against every byte, so hash collisions
// (including planted ones) only cost a comparison, never correctness.
// The whole walk is one inlined loop inside main() so the hot state
// lives in locals, not closure captures.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";

function main(): void {
  const inputDir: string = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  let inputName = "";
  for (const name of readdirSync(inputDir)) {
    if (name.endsWith(".in")) {
      inputName = name;
      break;
    }
  }
  const outputName: string = inputName.slice(0, -3) + ".out";

  const buf: Buffer = readFileSync(inputDir + "/" + inputName);
  const n: number = buf.length;

  // Table capacity: a power of two near n/6 slots, at least 1024. The
  // table doubles (rehashing from the stored hashes) if it ever fills
  // past 70%, which short-line files with many distinct lines can cause.
  let cap = 1024;
  while (cap * 6 < n) cap *= 2;
  let mask: number = cap - 1;
  let wrap: number = cap * 2 - 1;
  let table: Int32Array = new Int32Array(cap * 2);
  let distinct = 0;
  let writePos: number = n;

  if (n > 0) {
    // The file ends with a single LF, so the last line ends at n - 1
    // and the walk starts just before it. i === -1 acts as a final
    // boundary so the first line goes through the same code.
    let hash = 0x811c9dc5 | 0;
    let len = 0;
    for (let i = n - 2; i >= -1; i--) {
      const b: number = i >= 0 ? buf[i] : 10;
      if (b !== 10) {
        hash = Math.imul(hash ^ b, 0x01000193);
        len++;
        continue;
      }
      // A whole line: buf[start .. start+len) plus its LF.
      const start: number = i + 1;
      let h: number = hash ^ len;
      h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
      h ^= h >>> 15;
      let slot: number = (h & mask) * 2;
      for (;;) {
        const startPlus: number = table[slot + 1];
        if (startPlus === 0) {
          // First meeting from the end: the last occurrence. Compact
          // the line (with its LF) into the kept suffix. The
          // destination is never before the source, and copying
          // backward is safe under that overlap.
          const dest: number = writePos - len - 1;
          if (dest !== start) {
            if (len > 48) {
              buf.copyWithin(dest, start, start + len + 1);
            } else {
              for (let j = len; j >= 0; j--) buf[dest + j] = buf[start + j];
            }
          }
          writePos = dest;
          table[slot] = h;
          table[slot + 1] = dest + 1;
          distinct++;
          if (distinct * 10 > cap * 7) {
            const old: Int32Array = table;
            cap *= 2;
            mask = cap - 1;
            wrap = cap * 2 - 1;
            table = new Int32Array(cap * 2);
            for (let k = 0; k < old.length; k += 2) {
              const keptPlus: number = old[k + 1];
              if (keptPlus !== 0) {
                const keptHash: number = old[k];
                let s2: number = (keptHash & mask) * 2;
                while (table[s2 + 1] !== 0) s2 = (s2 + 2) & wrap;
                table[s2] = keptHash;
                table[s2 + 1] = keptPlus;
              }
            }
          }
          break;
        }
        if (table[slot] === h) {
          const other: number = startPlus - 1;
          let same = true;
          for (let j = 0; j < len; j++) {
            if (buf[other + j] !== buf[start + j]) {
              same = false;
              break;
            }
          }
          // Equal bytes plus an LF right after the stored copy means
          // the lengths are equal too (a line holds no LF itself).
          if (same && buf[other + len] === 10) break;
        }
        slot = (slot + 2) & wrap;
      }
      hash = 0x811c9dc5 | 0;
      len = 0;
    }
  }

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputDir + "/" + outputName, buf.subarray(writePos, n));
}

main();
