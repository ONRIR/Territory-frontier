# T-029 - Acceptance

- [ ] **A1. The rate is per second and the remainder is kept.** At a fixed fixture, the recorded income for a step and for
  a second is the measured one, the fraction below a man is carried rather than floored away, and the lost-remainder
  figure is stated. A test fails if the pool is floored each tick.

- [ ] **A2. The muster point is one tile, and sending it again moves it.** A `muster` command names an owned land tile; a
  second command moves the centre, and a test pins both, including the refusal for a tile the nation does not own.

- [ ] **A3. The spill is fixed and a full centre cannot throttle growth.** The man is raised at the first tile with room in
  a breadth-first walk over the nation's own land, ordered by hex distance from the centre and then by tile key; a replay
  reproduces the same order, and with the centre tile full the army still grows.

- [ ] **A4. The cap is his one man a tile, and the area alternative is separated by a test.** Under `'per-tile'` a second
  man on the same tile is refused; under `'area'` the three-tile fixture of the plan's 2.3 passes - three men on one tile,
  the ceiling 3, the nation exactly at its total - and the same fixture fails under `'per-tile'`. Both runs are recorded.

- [ ] **A5. No banked burst.** With every owned tile full the pool stops at one man's worth and the fraction stays where it
  is; when a tile frees, the banked man is placed there and the count resumes from zero. A test covers both halves.

- [ ] **A6. The whole-match comparison, not a final-gold check.** The measured net per step and per second against today's
  run on a fixed seed, with the treasury never negative at any step, and the figures stated with the box that produced them.

- [ ] **A7. The change is confined.** The density is still 24x18, `MARCH_TICKS_PER_HEX` is untouched, and nothing outside
  this task's plan's file list changes - nothing under `docs/`, `README.md`, `loop/state/`, or `tests/adversarial/`.
