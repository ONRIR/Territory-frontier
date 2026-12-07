# Where the measurement stands (2026-12-07 22:22)

**A working note, not a results document.** `results.md` stays the file numbers are cited from; this one tracks where
the measurement stands and what is still open. Its numbers are Node 22 on a 1 vCPU box, so they set shape and ratio,
not the owner's device.

Governing numbers (real engine, Node 22, 1 vCPU, 2 nations, seed 7, deterministic claim prep 28%/nation):
- real tick, fresh state per rep, 10 reps, 4,000 cells: 22.98 ms (worst 38.98); expands 19.59; settles 2.67
- 432 tick 6.17 (3 reps), 8,000 tick 42.08 (3 reps) - both need 10-rep reruns
- one accepted expand, in-tick: 0.208 ms at 4,000 (0.365 cold single-command is withdrawn)
- end-step alone: 432 1.60 | 4,000 9.31 | 8,000 16.07 | 16,000 17.00 | 32,000 67.70
- decide: 432 0.371 s | 4,096 6.018 s | 8,000 19.2 s | 16,000 63.7 s (p1) / 94.5 s (p2)
- decide split at 4,096: ownedTiles 26.9%, step calls 4.6% (expand 11.9 ms, build 262.4 ms), ~69% unattributed (settlement/gapTo)
- attempts: one build test per owned cell per decide, none accepted; expand attempts 44-50 flat
- buildScene: 4.09 / 7.82 / 9.52 / 16.29 / 48.39 ms; drawn 150 / 1,107 / 2,563 / 4,293 / 10,044; sort <1%
- settle scan reads the whole map twice, flat 1-8 nations

Open:
- 32,000 decide/apply/draw row (needs 8-12 min of decide; not run)
- 10-rep reruns for 432 and 8,000 ticks
- play-zoom buildScene once the user's zoom is known
- phone page importing the real module (single file, five clocks)
- wall-time split of settlement and gapTo (the 69% unattributed)

Scripts: bench2, counters2, expand1, scene3, tick, nations, decide1, genorders, intick, apply16, split, split2.
`inst/` is the instrumented copy of src (counters only, never commit).

## decide split, final (settlement dominates)
4,096 cells, decide 6,126 ms: nationYield 4,103.2 ms / 4,955 calls (67.0%), nationUpkeep 1,069.9 ms / 4,956 calls (17.5%),
ownedTiles 1,555 ms (nested inside settlement), step calls 272.2 ms (4.4%), enemyTiles 2.0 ms / 1 call.
Settlement 84.4% of decide; ~11% unattributed.
8,000 cells, decide 19,096 ms: nationYield 13,075.6 ms / 7,708 calls (68.5%), nationUpkeep 3,351.5 ms / 7,709 calls (17.5%),
ownedTiles 4,811 ms (nested), steps 976.5 ms (5.1%). Settlement 86%; ~9% unattributed.

Fix order the numbers support: settlement out of the per-candidate loop (84-86%), ownedTiles memo (nested, not additive),
step-per-attempt (4-5%). enemyTiles/gapTo is not a measurable cost.
