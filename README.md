# last-line-deduper-36dbe133

[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/wenwijaya/last-line-deduper-36dbe133/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/wenwijaya/last-line-deduper-36dbe133/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Last-Line Deduper for make.fun: collapse duplicate lines keeping each
line's last occurrence, in the order of those last occurrences,
byte-exactly, as fast as possible in Node 22.

## How it works

`main.ts` makes one backward walk over the raw input bytes. Walking
from the end, the first time a line is met is its last occurrence, so
a line is kept exactly when it is not already in the table of lines
met so far. Kept lines are compacted into the suffix of the same
buffer, so the answer is the tail of the buffer when the walk reaches
the start: no second pass and no output copy.

The table is open addressing with linear probing; each slot holds a
32-bit hash of the whole line and the offset of the kept copy side by
side in one `Int32Array`. A hash match is always verified against
every byte, so collisions only cost a comparison, never correctness.
The table doubles and rehashes from the stored hashes if it fills
past 70%.

The program reads the single `.in` file in `MAKEFUN_INPUT_DIR`
(falling back to `/input`) and writes the matching `.out` file in
`MAKEFUN_OUTPUT_DIR` (falling back to `/output`).

## License

MIT, see `LICENSE`.
