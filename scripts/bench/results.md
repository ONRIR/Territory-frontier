# Measured 2026-12-07, Node v22.23.5, 1 vCPU, main @9934ccc

State shape for every row: 2 nations, seed 7, budget 150, deterministic claim
prep (28% of land per nation, shared border, no AI in prep). Fresh state per rep.

## Real tick (AI order set replayed on a fresh state, all commands accepted)
| cells | commands (expand + end-step) | owned/nation | median ms | worst ms |
| 432 | 82 (80+2) | 113 | 6.17 | 6.30 |
| 4,000 | 96 (94+2) | 1,049 | 28.55 | 44.88 |
| 8,000 | 78 (76+2) | 2,092 | 42.08 | 53.27 |

## One accepted expand command
| cells | owned/nation | median ms | worst ms |
| 432 | 113 | 0.133 | 0.436 |
| 4,000 | 1,049 | 0.365 | 2.086 |
| 8,000 | 2,092 | 0.746 | 2.969 |
| 16,000 | 4,193 | 2.975 | 7.381 |
| 32,000 | 8,349 | 8.754 | 12.520 |

## End-step only (the 2 settle commands), fresh state
432 1.60 (7.09) | 4,000 9.31 (13.36) | 8,000 16.07 (21.29) | 16,000 17.00 (58.06) | 32,000 67.70 (69.30)

## buildScene (1280x720, fit camera)
| cells | drawn | buildScene ms | sort-only ms |
| 432 | 150 | 4.09 | 0.01 |
| 4,000 | 1,107 | 7.82 | 0.03 |
| 8,000 | 2,563 | 9.52 | 0.03 |
| 16,000 | 4,293 | 16.29 | 0.05 |
| 32,000 | 10,044 | 48.39 | 0.19 |

## End-step cell reads vs nation count (4,000 cells)
1 nation (2,098 owned): 8,392 reads | 2 nations (1,049 each): 8,392 | 4 nations (525 each): 8,400 | 8 nations (263 each): 8,416
-> the settle command walks the whole map (~2.1 reads per cell) and does not repeat per nation.

## decide() cost (one call, one nation)
432 tiles 0.371 s | 1,024 1.008 s | 2,025 2.112 s | 4,096 6.169 s | 8,100 17.36 s (quadratic)

Withdrawn: the full-step rows 0.54 / 3.01 / 6.21 / 25.26 / 33.31 (one mutating state
reused across reps). The flat 0.001 ms expand figure (batches with refused commands).

## See also

`NEXT.md` in this directory tracks where the measurement stands. It carries the ten-rep rerun of the 4,000-cell tick
(22.98 ms median, 38.98 worst) which supersedes the three-rep 28.55 ms above, and it records that the 0.365 ms cold
single-command expand figure is withdrawn in favour of the in-tick 0.208 ms - which is what reconciles the expansion
column with the apply row. Numbers here stay the ones cited by the design documents.
