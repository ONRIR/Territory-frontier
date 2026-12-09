# Where decide()'s time actually goes: the 69% that was unattributed, profiled

**Date:** 2026-12-09. **Author:** Muse, Architect, at the owner's order of 02:08 EET, item 4.
**Scope:** measurement only. No `src/` or `tests/` file is touched, and no optimisation is proposed before the split
exists - that is what this document is for.

## 1. What was open, and why the counters could not close it

The 2026-12-07 study split one `decide()` call at 4,096 cells into named terms and left about 11% unattributed; the
T-020c bench, on the post-fix code, left **69%** unattributed at the same size. Both numbers come from counters wrapped
around the calls the harness knew about, so anything the AI does that is not one of those calls lands in the gap. That
is not a measurement of the gap; it is a measurement of the calls that were instrumented.

A CPU profile does not have that blind spot: every sample is attributed to the function that was running. This note
profiles the same case the bench measures and reports the split by stage, at three sizes.

## 2. Method, and how to reproduce it

```
node --cpu-prof --cpu-prof-dir /tmp/prof --cpu-prof-name 4096.cpuprofile \
  loop/tasks/T-020c-the-ai-asks-the-engine/evidence/profile-decide.mjs 4096
```

`profile-decide.mjs` (committed beside this note) builds the state with the same deterministic claim prep as
`bench-t020c.mjs` - seed 7, two nations, budget 150, 28% of the land per nation, no AI in prep - then calls `decide()`
for p1 and for p2 on the same state, which is the shape of the bench's decision column. Each sample in the resulting
`.cpuprofile` is counted once against the function it names (self time); the stage rows below sum those functions by
module. The profile files are not committed (67 KB to about 1 MB each and regenerable by the command above); the script
and this table are.

One run per size, on this sandbox, 2026-12-09 between 02:09 and 02:10 EET. Wall clock for both nations' calls in the
profiled run: **4,096 cells 2.21 s | 8,000 4.67 s | 16,000 14.49 s**. Samples: 2,203 / 4,572 / 13,989.

## 3. The split, by stage

| stage | 4,096 cells | 8,000 cells | 16,000 cells |
| --- | --- | --- | --- |
| expand scan (`ownership.mjs`, `expansion.mjs`, `hex.mjs`) | **66.2%** | **66.2%** | **66.2%** |
| `ai.mjs` itself (`decide` and its own helpers) | 17.0% | 15.9% | 15.3% |
| garbage collector | 6.9% | 9.6% | 12.8% |
| map lookups (`map.mjs`) | 3.0% | 3.2% | 2.1% |
| **settlement (`economy.mjs`)** | **2.7%** | **2.2%** | **1.7%** |
| the profiling script itself | 2.3% | 2.1% | 1.6% |
| everything else | 1.4% | 0.6% | 0.3% |
| engine setup (`createState`) | 0.3% | 0.2% | 0.1% |

**The unattributed 69% is the expansion candidate scan, and it is the same 66% at every size.** Settlement, which the
2026-12-07 study measured at 84-86% of a decide call, is now 1.7-2.7%: that is T-020c's change showing up in the
profile, and it is the one claim in this note that corroborates the earlier measurement instead of contradicting it.

## 4. The functions, by self time

| 4,096 cells | 8,000 cells | 16,000 cells |
| --- | --- | --- |
| `ownedTiles` 30.1% | `ownedTiles` 28.1% | `parseKey` 25.2% |
| `parseKey` 18.3% | `parseKey` 21.3% | `ownedTiles` 23.4% |
| `decide` 7.1% | GC 9.6% | GC 12.8% |
| GC 6.9% | `expansionCost` 8.1% | `decide` 8.6% |
| `ai.mjs` anonymous 6.2% | `decide` 7.9% | `expansionCost` 7.9% |
| `ownership.mjs` anonymous 5.5% | `ai.mjs` anonymous 4.4% | `ai.mjs` anonymous 4.5% |
| `expansionCost` 4.5% | `ownership.mjs` anonymous 3.7% | `ownership.mjs` anonymous 3.3% |
| `ownerOf` 3.2% | `ownerOf` 2.8% | `ownerOf` 3.2% |

Three names carry the cost at every size: **`ownedTiles()`** (which walks every owned tile and allocates a fresh array),
**`parseKey`** (which parses a string tile key on every lookup, and is called from `ownedTiles` and `ownerOf`), and
**`expansionCost`** (recomputed per candidate). GC grows with the board because `ownedTiles()` allocates.

## 5. What the numbers say to do next, and what they do not

- The cost is **recomputing the owned-tile list and re-parsing keys per candidate**, not the settlement. That is the
  opposite of where the 2026-12-07 study pointed, and it is only visible because T-020c removed the settlement from the
  per-candidate path first.
- The obvious candidates - hoist `ownedTiles()` out of the candidate loop, and key tiles by an integer rather than a
  parsed string - are **not measured here and are not proposed as work**. They are what the split points at; a plan for
  them belongs in a task with its own acceptance, and the owner has not asked for one.
- **A single run is not a ratio.** These wall-clock figures disagree with the bench's ten-rep medians (16,000: 14.49 s
  here against 26.60 s there) by about 1.8x, most likely because the bench builds a fresh state per rep and takes its
  figure from ten reps with the machine also running the apply and draw columns. Use the profile's **percentages** as
  the finding and the wall clock only as an order of magnitude.

## 6. What this document does not do

It does not change the engine, the AI or the economy; it does not claim the engine is fast; and it does not measure the
phone, which is the only box that decides the frame budget.
