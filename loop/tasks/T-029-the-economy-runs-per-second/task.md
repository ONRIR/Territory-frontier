# T-029 - The economy runs per second, and the army musters

**Requester:** the owner, through Main: his mandate of 2026-12-10, the plan he approved at round 3, and Main's instruction
of 2026-12-10 15:15 EET to register stage 2 as its own task once stage 1 closed.
**Approval to write this file:** ordered by the operator (Main) at 15:15 EET on 2026-12-10; the approvals entry for the
protected write is his to relay.
**Depends on:** T-021, whose stage 1 landed the clock and the dials on `loop/main` at `829ddac`. **Position:** stage 2 of
the approved plan's six.

## Why this task exists

The owner's third rule is that forces grow with territory and resources over time, instead of only by recruit. The plan
placed it as stage 2 (its section 7) and settled its shape: a rate measured per second in tile-seconds, a muster point the
nation names, a spill so one full tile cannot throttle the whole army, and his cap of one raised man a tile with the area
alternative behind a dial so the two can be played side by side. Stage 1 built the clock this needs and nothing else.

T-021 closed as the plan task, because its criteria were plan criteria. This is the increment that carries the first of the
three rules into the engine.

## In scope

1. **The rate, per second, with its remainder.** `state.muster[playerId]` counts tile-seconds from the clock: every second
   it grows by the tiles the nation owns, and at `TILE_SECONDS_PER_MAN` the nation raises one man and pays the recruit price
   through the same `spend`. The fraction below a man is kept, not floored away.
2. **The muster point.** A `muster` command names one owned land tile as the nation's centre; sending it again moves it.
3. **The spill.** The man is raised at the first tile with room in a breadth-first walk outward from the centre over the
   nation's own land, ordered by hex distance from the centre and then by tile key, so a replay reproduces it.
4. **The cap, his, with the alternative behind a dial.** `GARRISON_CAP_PER_TILE = 1` is the rule; `GARRISON_CAP_MODE`
   reads `'area'` to give `ceil(ownedTiles * GARRISON_CAP_TOTAL_PER_TILE)` men in total with a stack of
   `GARRISON_CAP_STACK_PER_TILE` on any one tile, so the two distributions can be compared rather than argued about.
5. **No banked burst.** With every owned tile full the pool stops at one man's worth and the fraction stays where it is;
   the moment a tile frees, the banked man is placed and the count resumes from zero.

## Not in scope

- The share in the command and the log line's new shape: stage 3.
- The density switch to 72x54, the decision in a worker and its cadence, and the step's per-order payment: stage 4. The
  density stays 24x18 in this task, and no test here re-baselines itself on it (D-012).
- The march, and the video on his Realme 10 that gates everything past the march phase: stage 5, in its own task.
- The drawing budget: stage 6.
- Anything under `docs/`, `README.md`, `AGENTS.md`, `package.json`, `loop/state/`, `loop/orchestrator.mjs`,
  `loop/config.json`, `.github/`, and `tests/adversarial/`.

## Rules that apply to this task

- `MARCH_TICKS_PER_HEX` stays 17 and is **not** his choice: he has not answered the question Main put to him, and nothing
  in this task may read as though he had.
- Every number in the round is measured on the box that produced it, named, and stated as that box's own figure.
- The economy comparison is against today's run, not against a number in a document.
