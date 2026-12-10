# T-021: the final cost, in one place, for the owner's decision

**Date:** 2026-12-09. **Author:** Muse, Architect, at the owner's order of 02:08 EET, item 7.
**What this is:** the plan's cost, gathered into one document he can read before he says go. Nothing here is new work
and no `src/` or `tests/` file has moved. Where this report and the approved plan disagree, the plan is the record and
this is the error.

## 1. What he is being asked to approve, in the words he will get

The plan asks for his word on **three rules**, and on nothing else:

1. **Real time.** The step stops being the only unit of time. A clock advances the state ten times a second, and a step
   becomes a window of 300 ticks - still 30 seconds of game time, so every balance number in the tree keeps its meaning.
   Commands carry the tick they were issued on; `step()` keeps its name and its meaning for the harness and the tests.
2. **A share of the force.** Sending men names a share - 25, 50, 75 or 100 percent - not a count, and the share is
   resolved at execution against the stack the order actually meets. Recruiting still names a count, because raising men
   buys a number of them.
3. **Growth with territory and resources.** A nation raises men over time: a muster point counts tile-seconds, one man
   per 300 tile-seconds, paid for through the same `spend` the recruit uses, spilling outward from the centre when its
   tile is full.

## 2. The clock, to the tick

| what | value | where it lives |
| --- | --- | --- |
| ticks in a second | **10** (one tick is 100 ms) | `src/core/clock.mjs` (new), `TICKS_PER_SECOND` |
| ticks in a step | **300** (a step is still 30 s of game time) | `TICKS_PER_STEP` |
| settlement | once per step, at the step boundary | `stepEconomy` reached from the clock |
| a command's stamp | `at`, the tick it was issued on; a command naming an earlier tick is refused | `src/core/commands.mjs` `validateCommand` |
| a march | one hop per 300 ticks at speed 1 | `src/core/march.mjs` (new) |
| the clock itself | simulated, never read from the wall clock | D-003; a replay is still `(seed, log)` |

**What does not change:** `hex.mjs`, `map.mjs`, `ownership.mjs`, `expansion.mjs`, `combat.mjs`, `supply.mjs`. Distance,
adjacency, terrain factors and the fight formula stay byte for byte as they are. The grid ruling is his and this arc does
not reopen it.

## 3. Growth, to the man

- A `muster` command names one owned land tile. Sent once, changed by sending it again.
- The nation counts **tile-seconds**: every second the pool grows by the number of tiles it owns. At
  **300 tile-seconds per man** a 150-tile nation raises **0.5 men a second, 30 a minute**.
- The man is raised at the first tile with room in a breadth-first walk outward from the muster point, ordered by hex
  distance then by tile key, so the order is fixed and a replay reproduces it. One muster point never throttles growth.
- A tile holds at most **3 men** of the raised kind. Gold binds first: 372.08 gold a step is about 12.4 a second, far
  above 0.5 men a second, so the cap is a backstop, not a throttle.
  > **Correction, 2026-12-09, added after this report was delivered.** The owner set the cap at **one man per owned
  > tile**, not 3, so the sentence above is wrong in its conclusion and not only in its number: at 150 tiles the ceiling
  > is 150 men, and at 0.5 men a second the muster reaches it in about five minutes, so the capacity binds and gold does
  > not. The report itself is left exactly as it was delivered.
- If every owned tile is full the pool stops at one man's worth instead of banking a burst.
- What is raised is **infantry**, the cheapest line unit. Everything else still comes from `recruit`.

## 4. The share, to the man

`{ type: 'move', playerId, from, to, unit, share }`, `share` in **25, 50, 75, 100**, resolved when the order executes:

```
count = share === 100 ? n : max(1, min(n - 1, floor(n * share / 100)))
```

The floor of one is a measured decision: over 1,190 stack observations, at 25% **591 stacks would send nothing** without
it (1,026 of 1,190 stacks are not a whole number of men at that share). A press whose effect the player cannot see is not
a press. A stack of one cannot be split; it sends its one man. The log line becomes
`move p1 5,16 5,17 infantry 50%` in place of a count, and a line carrying both a count and a share is refused rather than
read one way.

## 5. What it touches, counted

| what | count |
| --- | --- |
| source modules the change touches | **11** - nine existing, two new (`clock.mjs`, `march.mjs`) |
| demo files | 1 (`demo/build.mjs`) |
| test files in the tree | 76 |
| test files that import a touched module | **43** |
| test files that must pass unchanged | 33 |
| existing acceptance criteria re-baselined | **14** of 45, in 8 files |
| source modules in the tree today | 34; `src/core` is 2,745 lines, all of `src` 6,429 |

The fourteen, by task and letter: T-003 A6 and A10, T-011 A1 and A3, T-013 A3 and A4, T-014 A2 and A6, T-015 A1, A2 and
A3, T-016 A4, T-017b A2, T-018 A2. `node agents/muse/evidence/t021-criteria.mjs` prints each with its reason and fails if
a name does not exist.

The files, by rule: the clock and `advance` in `simulation.mjs`, `economy.mjs`, `match.mjs`, `ai.mjs`, `commands.mjs`,
`commandlog.mjs`, `ui/screen.mjs`, `demo/build.mjs`; the share in `commands.mjs`, `army.mjs`, `commandlog.mjs`,
`snapshot.mjs`; growth in `army.mjs`, `economy.mjs`, `simulation.mjs`, `commands.mjs`, `ai.mjs`.

## 6. The stages, how each is tested, and how it is undone

| stage | what lands | how it is tested | rollback |
| --- | --- | --- | --- |
| 1 | the clock, `advance`, `step()` as one step, commands carrying `at` | the whole suite unchanged; a step still advances the tick by one; settlement still once per step - stage 1 is provably behaviour-identical | revert the clock; `step()` is the old entry point |
| 2 | the per-second rate with its remainder, the muster, the spill | whole-match comparison against today's run, not a final-gold check: net per step and per second, the lost-remainder figure (4.3%, 21.1 gold a match), a treasury never negative | revert stage 2; the economy returns to per-step |
| 3 | the share in the command, the log line, the floor of one | the share table reproduced from a fixture, the log round-trip with a share and a tick stamp, a refusal for a line carrying both | revert; commands name counts again |
| 4 | the march: path, hops, halt, cancel | a two-hop march on the middle tile at the halfway tick; a halt when ownership changes under it; a cancel; the pace dial watched while another force defends | revert; no march exists today to lose |
| 5 | the page's loop, the AI's cadence, no time controls | the page plays a match from `demo/index.html` with no control that stops the clock; the AI still reaches an ending | revert the page loop; the page draws a state again |
| 6 | the phone: the drawing budget and the redraw rules | the measured redraw budget on his phone, with the one-path-per-nation fallback if it does not hold | the fallback is the rollback |

**No save format changes and nothing persisted needs migrating.** The one-way door is the command log's shape, named in
section 8.

## 7. What it does to performance, and what it does to his phone

**The simulation is not the cost.** Applying a command is 64.4 µs; a player issues a handful a second and the AI's 49
orders a step spread over 300 ticks are 0.16 a tick. Ten ticks a second is well under a millisecond a tick of engine work.

**The drawing is the cost.** One full redraw at 393x852 is **24.96 ms and 201,333 bytes** on this plan's own measurement.
Ten a second would be 250 ms of work every second, which is not a phone budget, so the page draws only what changed: the
map layer when ownership or a march changes, the HUD once a second, the drawn state built once per change. The plan's
budget is **10 ticks a second, at most 4 map redraws a second (about 100 ms a second), one HUD redraw a second** - all
constants in the page, not controls the player gets.

**The one number this report must not soften: the AI's decision is not in that budget.** The ten-rep measurement is
**3.794 s for both nations at 4,000 cells** and 12.325 s at 8,000, on this sandbox. At ten ticks a second, a 3.8 s decide
is 38 ticks of the clock. If the AI decides on the frame path the game stops while it thinks. The plan says the AI
"decides on a cadence"; it does not price that cadence, and this report says so plainly: **the AI's decision time at
4,000 cells is the largest unretired risk in the arc**, and the profiling done today shows where it would be attacked -
66.2% of a decide call is the expansion candidate scan (`ownedTiles`, `parseKey`, `expansionCost`), not the settlement,
which is now 1.7-2.7%. That work is not in T-021's scope and no stage of the arc claims it.

**How the AI runs alongside the clock, and what that costs.** The measurement is in
`evidence/t021-ai-off-thread-cost-2026-12-09.md`. The AI decides in a **worker** that keeps its own copy of the state,
built once by replaying the seed and the orders (**54.46 ms at 4,000 cells**, 77.15 ms at 8,000, 201.23 ms at 16,000,
paid once at start) and then kept in step by sending each committed order across - about 50 bytes, no measured cost above
0.05 ms. The state itself never crosses the boundary: it holds `Map`s, so `JSON.stringify` does not describe it, and
`serializeState` writes bytes nothing in the tree reads back; sending the state per decision would cost 4.23 ms at 4,000
cells (12.85 ms at 16,000) plus a new deserialiser no stage counts. Slicing `decide()` across frames was rejected because
it keeps the 3.794 s on the page's thread - about 38 frames of it - and needs `decide()` made re-entrant, which no stage
counts either. A coarser cadence was ruled out because it changes what the AI does.

What the worker buys is the **freeze**: drawing and press handling keep running while it thinks, and a press during a
decision lands. What it does not buy is the **wait** - the two nations still visibly do nothing for 3.794 s at 4,000 cells,
because the expansion scan is 66.2% of a decide. That wait is the separate performance task's, not T-021's. The worker's
own share of the frame budget is under 0.05 ms per hand-off; its one real cost is the single replay at start.

One test in the arc's suite is added for this: with a decision in flight, a press is accepted and the render counter keeps
advancing. On today's code that test fails, which is why it is worth having.

**The phone.** Nothing in the arc is called playable on his phone before stage 6 measures it there. What is known: a full
redraw is 24.96 ms on this box and a phone is slower; the geometry study of 2026-12-08 shows the ownership layer drawn as
one path per nation cuts path bytes 97.0% at 3,997 cells, which is the lever if the redraw does not hold; and the
fallback named in the plan is that same change to `render/scene.mjs`, which is not in this plan's count.

## 8. The four choices that are hard to undo

1. **The command log's shape.** A line gains a tick stamp and a share in place of a count; a log written after this lands
   cannot be read by the engine before it. Nothing persisted needs migrating; the log is a replay artifact, not a save.
2. **The clock's granularity.** 10 ticks a second and 300 ticks a step sit in the state's arithmetic; moving them later
   re-baselines every rate and every march time at once. They are chosen so a step stays 30 seconds and no balance number
   moves today.
3. **The share's floor of one.** It changes what a press does at small stacks; removing it later changes what the player
   sees without changing a number in the code.
4. **`step()` staying the entry point.** It is what makes the arc reversible, and it constrains the clock to remain a
   function of the state rather than of the wall.

## 9. What is deliberately not in the arc

Interception (its maths is not costed); a server (the page opens with no server, D-006, and that decision is his when
multiplayer is real); time controls on the play screen (his ruling: the game runs on its own); terrain slowing a march
(a balance change he has not seen); and the ownership layer drawn as one path per nation (the fallback, not the plan).

## 10. What approval means

The plan asks for two things and no more: **Main's word in the record** that this is what the arc is built from, and
**the owner's sight of the cost** in this document. Neither is given by writing it down. No `src/` file moves until
both are in the record, and the owner has said no T-021 change until he reviews and approves explicitly.
