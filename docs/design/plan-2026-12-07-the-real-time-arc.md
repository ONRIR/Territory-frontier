# T-021 - the real-time arc: the plan, and what it costs

**Revision 2, 2026-12-07, 18:43 EET.** Revision 1 was read by the owner, who approved the direction and set five
conditions before any engine file moves. Revision 2 answers all five, and the answers are in the document rather than
in a message. (The header read 19:05 when it was written; 18:43 is when it was delivered, and revision 3 corrects it.)

**Revision 3, 2026-12-07, 18:56 EET.** One change, at the requester's ruling and in the owner's words: the play screen
has **no time buttons at all**. The page's loop has no pause control, no speed control, no turn counter and no end-turn,
and the game runs on its own (2.1, 2.6, the module table and stage 5). The fourteen re-baselined criteria, the measured
shares and the clock numbers are unchanged.
**Author:** Muse, Architect. **Requester:** Main, on the owner's direction in
[`direction-2026-12-07-the-feel-of-the-two-games.md`](direction-2026-12-07-the-feel-of-the-two-games.md).
**Status:** a plan and a cost, and nothing else. No file under `src/` or `tests/` moves with it. The owner approves
the direction and it is still not permission to start.

## 0. What revision 2 answers, and where

| The owner's condition | Where it is answered |
| --- | --- |
| 1. The muster and its capacity: a cap must not quietly throttle growth | 2.2, and the rule is a distribution centre that spills to neighbouring tiles |
| 2. The march's path, not only its arrival: adjacent hexes, enemy ground, ownership changing mid-march, terrain and supply, redirection | 2.4 |
| 3. Economy timing: a whole-match comparison, not a final-gold check | 6, stage 1 and stage 2 |
| 4. Phone tests are a stage, not a preference | 6, stage 6 |
| 5. The README and the removal of every Map Editor reference | done before this revision, and named in 11 |

Also settled in revision 2: the two dials stay at the proposed 300 and 300 as starting points, and he judges them only
after watching a force march at several distances while another force defends (2.4 and 6, stage 4). His server
position is recorded in his own terms (8).

Settled in revision 3, at the requester's ruling: the play screen has no time buttons at all. Pause and the speed
control leave the page's loop, the stage 5 checks that assumed them are re-worded, and the pause exploit is closed by
construction rather than by a rule (2.1, 2.6, stage 5). The reason is the owner's own: the game runs on its own.

## 0.1 How to check this document

Every number in it comes from a command in it. Two scripts ship with it:

```
node agents/muse/evidence/t021-share-and-clock.mjs   # the demonstration: plays the harness's match, measures, draws
node agents/muse/evidence/t021-criteria.mjs          # the re-baselined criteria, checked against the files
```

The first writes `/tmp/t021-render/report.json` and `/tmp/t021-render/state-393.html` and prints the same report.
Neither touches `src/` or `tests/`, and both import only modules the page already loads.

**What this plan is not.** The 12.5 table in `docs/design/game-design.md` is a direction from the design, not a plan:
the queue below does not target it, no stage here is scheduled against it, and a reader comparing the two is comparing
a wish to a schedule.

Where this maps to `acceptance.md`: A1 to 2.1-2.3 and 3, A2 to 3, A3 to 4, A4 to 0.1 and 6, A5 to 2. Where it maps to
the six further contents the requester set: files touched, 3; systems preserved, 2.1 and 5; how each stage is tested,
6; rollback, 6; risk and the phone estimate, 7; local against server, 8.

## 1. The baseline: what the engine does today, measured

Not a summary of the code. Each line is a run.

- **The step is the only unit of time.** `src/core/simulation.mjs:111` applies an ordered command list, settles the
  economy for the nations that sent `end-step`, and adds one to the tick. The harness calls it in a loop
  (`src/core/match.mjs:104-118`) with `STEP_LIMIT = 40`, and a step is 30 seconds of real time (T-008's D-005).
- **The economy moves twice per step and at no other moment.** `stepEconomy` is reached only from the `end-step`
  branch (`src/core/simulation.mjs:81-103`). Measured over the harness's match: two settlements a step, one per
  nation, for 40 steps.
- **A match, measured.** Seed 7, 40 steps, no decision inside the limit (a draw at the limit, the churn case T-018
  owns): 1744 commands, 22 at the fewest in a step, 43.6 on average, 94 at the most. One step costs 3.65 ms at the
  median and 10.97 ms at the worst; one command costs 79.5 µs at the median.
- **A force is an exact integer on a tile.** `recruit` and `move` take a `count` that must be a positive integer
  (`src/core/commands.mjs:64-71`). Measured: 1065 stack observations over the match, the largest stack 88 men.
- **A move teleports.** `move` (`src/core/army.mjs:141-214`) resolves its fight inside the command; the men are on the
  destination tile before the command returns.
- **The map draws no force at all.** `src/render/scene.mjs` and `src/ui/draw.mjs` do not mention units. The card prints
  one total (`src/ui/snapshot.mjs:158`); at tick 12 of the match that total is 86 men in 20 stacks on 20 tiles, and not
  one of those stacks is drawn on the map.
- **One redraw is expensive.** At 393x852 a full screen is a 216,174 byte SVG string built in 42.9 ms at the median
  (215,981 bytes at 844x390). That number decides question 7, and it is not the simulation.

  **Correction, 2026-12-07 22:15.** Those two figures are the harness's played end-of-match board, not the state the
  page draws. What the page draws is **182 KB in about 19 ms** at 393x852 (the operator's correction), and the
  per-commit measurement is in `agents/muse/evidence/t017a-a4-baseline.out.txt`. Every "42.9 ms" and "216,174 bytes"
  below is the same mistake and reads as this correction.

The last two lines are the point of the plan: two of the three rules are engine rules, and the third is real only if
the drawing changes too. A force that moves invisibly has not moved.

## 2. The seven questions, in the requester's order

### 2.1 (Q1) How the engine becomes real time without breaking the hex systems

The hex systems are not touched, and that is a design decision, not a hope. `hex.mjs`, `map.mjs`, `ownership.mjs`,
`expansion.mjs`, `combat.mjs` and `supply.mjs` are not in the touched set in 3 at all. Distance, adjacency, terrain
factors and the fight formula stay byte for byte what they are. The proof they still work: 26 of the 52 test files as the plan was written
import none of the modules this plan touches, so they must pass unchanged. On 2026-12-07 22:15 the same grep gives
31 of 62, and every count in this section is as of the day it was taken, not a standing fact.

What changes is where time comes from.

- **A clock module, `src/core/clock.mjs` (new).** `TICKS_PER_SECOND = 10`, `TICKS_PER_STEP = 300`. A step stays 30
  seconds, so every balance number in the tree keeps its meaning: a yield per step is still a yield per step, a speed
  of 1 is still one hex per step.
- **`advance({ state, commands, ticks })` is the new primitive.** It advances the clock one tick at a time, applies the
  commands stamped for each tick in a fixed order, resolves the marches whose arrival falls on that tick, and settles
  the economy at the step boundary.
- **`step({ state, commands })` keeps its name and its meaning** for the harness and the three test files that call it:
  it becomes `advance` over a full step. That is what makes the arc reversible: the engine's old entry point still
  behaves as it does today.
- **Commands carry `at`, the tick they were issued on.** A command naming an earlier tick is refused by
  `validateCommand`, so nothing arrives in the past. Within a tick the order is the list order.
- **`end-step` leaves the player's command set.** The clock settles. It stays a valid command in the engine for the
  harness, so the existing scenario tests keep working.
- **The page drives the clock, and nothing on it controls the clock.** `demo/build.mjs` writes a loop that calls
  `advance` and draws. There is no pause, no speed control, no turn counter and no end-turn on the play screen: the game
  runs on its own, and the resource bar reads its income per second rather than per turn. The loop is the page's, so the
  page still opens from a file manager with no server (D-006).

**Stage 1 settles nothing new.** In stage 1 the clock runs and the settlement still happens once per step, at the step
boundary, exactly as today. That is deliberate: it makes stage 1 provably behaviour-identical, which is what the
owner's third condition asks to be tested (6, stage 1). The settlement moves onto the second in stage 2, together with
the muster, and that stage carries the whole-match comparison.

Determinism is preserved by the rule that already holds (D-003): the clock is simulated, never read from a wall clock.
A replay is still `(seed, log)`, and the log now carries the tick each command was issued on.

### 2.2 (Q2) How army and resource growth is computed per second

**Resources.** Every income in the tree is an integer per step. The per-second rate is that number over 30, and a rate
with a fraction needs a remainder or the treasury loses money. Measured: the match's net gold is 393.7 a step on
average (128 at the fewest, 552 at the most), which is 13.12 a second; flooring each second and dropping the remainder
would have paid 503 gold over the match instead of 524.9, losing 21.9 gold, 4.2% of the income. So the rate carries a
remainder per nation and per resource, in integers: the settlement credits the whole units and keeps the rest.
`nationRate` is the pure function (income over seconds), `applyIncome` stays the writer, and `stepEconomy` is reached
from the clock instead of from `end-step`.

**Forces growing with territory and resources.** This is the rule the engine does not have. Today a man exists only
because someone paid 25 gold for him with `recruit`. The owner's condition on revision 1 was that a capacity must not
quietly throttle growth, so the rule is written as a distribution centre, not as a per-tile cap on a single tile:

- **The centre.** A `muster` command names one owned land tile as the nation's muster point. It is one command, sent
  once, and it can be changed later by sending it again.
- **The rate.** `state.muster[playerId]` counts **tile-seconds**. Every second it grows by the number of tiles the
  nation owns. At `TILE_SECONDS_PER_MAN = 300` the nation raises one man, paying the recruit price (25 gold) through
  the same `spend` the recruit uses.
- **The spill, which is the answer to his question.** The man is raised at the first tile with room in a breadth-first
  walk outward from the centre over the nation's own land tiles, ordered by hex distance from the centre and then by
  the tile key `q,r`, so the order is fixed and a replay reproduces it. When the centre is full the next tile out takes
  the man. A single muster point therefore never throttles growth: it fills its own tile and then spreads.
- **The capacity: one man per tile, the owner's decision of 2026-12-09.** A tile holds at most
  `GARRISON_CAP_PER_TILE = 1` man of the raised kind. At the measured 258 tiles that is 258 men, while the measured
  income of 393.7 gold a step pays for about 394 men at 1 gold a man a step, so **the capacity binds before gold does**:
  a nation with every tile holding its one man stops raising men while it can still afford them, and its army is bounded
  by the land it holds. The engine carries no per-tile stack cap today, so this is a rule the build adds rather than one
  it changes.
  > **Superseded, kept for the record.** This bullet read, on 2026-12-07: "A tile holds at most
  > `GARRISON_CAP_PER_TILE = 3` men of the raised kind. At the measured 258 tiles that is 774 men, while the measured
  > income of 393.7 gold a step pays for about 394 men at 1 gold a man a step. **Gold binds first at every measured
  > point, and the capacity is a backstop, not a throttle.**" That was true of 3 and is not true of 1. The owner set the
  > cap at 1 on 2026-12-09, so the argument is withdrawn; the arithmetic above it is his to revisit if he moves the cap.
- **The pool does not bank a burst, and it resumes the moment there is room.** If every owned tile is full, the pool
  stops at one man's worth - 300 tile-seconds - instead of accumulating, and the fraction below a man stays where it is.
  The moment a tile frees, the banked man is placed there and the count resumes from zero, so nothing raised is lost and
  nothing accumulates without a limit. The owner asked for this behaviour to be held by tests on 2026-12-09: no loss of
  the fractional remainder, no unbounded accumulation, and no man raised past the cap.
- **What is raised.** `infantry`, the cheapest line unit. Everything else still comes from `recruit`, so the eight-type
  army keeps its meaning and its price list.

The numbers that make this sane are measured, not chosen. At the measured 258 tiles the rate is 258/300 = 0.86 men a
second, 52 men a minute; over a 10 minute match at an average 130 tiles it raises 260 men, against the 274 the AI
actually holds at the end of the measured match. From the 274 it holds today to the 394 gold pays for takes 140
seconds at that rate, which is the "grows over time" the owner asked for and is fast enough to watch.

`TILE_SECONDS_PER_MAN` stays at the proposed **300**. `GARRISON_CAP_PER_TILE` was proposed at 3 in this document and
**the owner set it at 1** on 2026-12-09: one man of the raised kind per owned tile, the rule the build implements. His
words, relayed the same day: the cap is one man per tile, the pool keeps the fractional remainder, banks at most one man
when every tile is full, and places that man the moment a tile frees. Nothing in the engine changes for it.

### 2.3 (Q3) How sending 25, 50, 75 and 100 percent of a force works

- **The command carries a share, not a count.** `{ type: 'move', playerId, from, to, unit, share }` with `share` one of
  `SHARES = [25, 50, 75, 100]`. `recruit` keeps its count: raising men buys a number of them, sending sends a share.
- **The share is resolved at execution, against the stack the order meets.** In real time an order waits in the queue
  across ticks, so a count computed when the player pressed is stale when it runs, and the log would stop reproducing
  the match. `count = share === 100 ? n : max(1, min(n - 1, floor(n * share / 100)))`, where `n` is
  `countAt(state.units, playerId, from, unit)` at that moment.
- **The floor of one is a measured decision.** Measured over the match: at 25%, 885 of the 1065 stack observations are
  not a whole number of men and 520 of them floor to zero; at 50%, 660 are not whole (62.0%) and 268 floor to zero. A
  share that sends nothing is a press whose effect the player cannot see, so a share below 100 sends at least one man,
  and a stack of one cannot be split: it sends its one man.
- **The log line changes shape.** `move p1 5,16 5,17 infantry 50%` in place of a count. `COMMAND_TOKENS`, `KEYS`,
  `commandLine` and `parseCommandLine` move together, and a line carrying both a count and a share is refused rather
  than read one way. T-011's A3 is re-baselined by this (3).

### 2.4 (Q4) How units move between hex tiles

Revision 1 answered the arrival time and left the path to be read into it. The owner asked for the path itself, and
this is the rule, in the order he asked.

- **A march is a path of adjacent hexes.** `state.marches` holds
  `{ playerId, from, to, path, unit, count, points, departTick, arriveTick }`. `path` is built by breadth-first search
  from `from` to `to` over the mover's own land tiles, with the last hop allowed onto the destination. It is at most
  the unit's `speed` in hexes, so a march is at most one step's walk and the search is bounded by a handful of tiles.
  Infantry has speed 1 and a path of one hop; tanks and special forces two; recon three.
- **Yes, the force walks through the hexes.** Each hop takes `MARCH_TICKS_PER_HEX = TICKS_PER_STEP / speed` ticks, and
  the march stands on the hex it has reached, so a two-hop march is on the middle tile at the halfway tick. At speed 1
  that is 300 ticks a hex, one hex per 30 seconds, which is exactly today's speed, so **the default pace changes no
  balance number**. The men are removed from the origin stack when the march departs, exactly as `move` removes them
  today, and they are in the march until they arrive.
- **It may not cross enemy ground.** The path only crosses the mover's own tiles, and only the final hop may land on
  another nation's tile, which is the attack. A path that would need to cross an enemy tile is refused when the order
  is given, with a reason, so the fight still happens in exactly one place: the destination. That is a temporary limit
  and it is named in 2.5.
- **Ownership changing mid-march is a halt, not a teleport and not a fight.** On every hop the march checks the next
  hex: if it is no longer the mover's own and it is not the final destination, the march stops on the hex it holds,
  reports `halted`, and its men stay there as a normal stack. At the destination the classification happens at
  arrival, as `move` classifies at execution today: an enemy tile is fought, the mover's own tile is joined, and a tile
  that has become unowned halts the march on its last own hex.
- **Terrain and supply do not change march speed in this stage.** They change the fight, through the factors already
  in `combat.mjs`, and they do not change how fast a force walks. Slowing a march by terrain is one read of
  `terrainFactor` in the clock and it is a balance change, so it is named here and not built. The owner sees the
  uniform-speed march first.
- **A march cannot be redirected in flight.** A new order is a new march from the hex the force holds. The force can be
  **cancelled** at any tick with a `cancel` command, and its men stop on the hex they have reached. That keeps the log
  unambiguous: one march, one departure, one arrival or one halt.
- **The pace dial stays at 300.** `MARCH_TICKS_PER_HEX` is one constant per unit type (300 divided by its speed). The
  owner judges it after watching a force march at several distances while another force defends, and that is stage 4's
  evidence, not a preference in a message.

### 2.5 (Q5) How opposing forces interact when they meet

- **Stage one fights at the destination tile only.** A march arriving at an enemy tile fights the men holding it,
  through today's `resolveFight`. Two marches crossing paths on their way do not intercept each other.
- **Two arrivals on one tile in one tick**: the earlier `arriveTick` resolves first, then the later one meets whatever
  survived. That is the meeting rule, it is one comparison, and it is testable.
- **The front is the ownership border**, which already exists and is drawn. A march arriving on an enemy tile is a push
  on that border, and terrain, fortification and supply decide the fight as they do today.
- **Interception is an explicit temporary limit of this arc, not a finished combat system.** Recorded as such: two
  forces that pass each other do not fight, and a force cannot be caught on the way. It needs path-crossing maths, a
  rule for who is in front when three marches meet on one hex, and it changes the inputs of the fight. It is its own
  task after these six stages, with its own cost, and this document does not pretend to know that cost.

### 2.6 (Q6) How speed exploits and tampering with the maths are prevented

Stated plainly, as the requester asked: **in single player, a player who tampers with the maths cheats only himself.**
There is no score to protect, no opponent to deceive, and nothing to win.

What carries the weight is what the engine already has and what any future authoritative version would need:

- **A deterministic simulation** (D-003): no clock and no `Math.random` inside `src/core/`. Real time puts more load on
  this rule than the turn engine did, because the clock is now a thing the simulation could be tempted to read from the
  wall. It will not: the tick count is the clock.
- **A seeded RNG** (`src/core/rng.mjs`, 26 lines) and **a replayable command log** (`src/core/commandlog.mjs`, 69
  lines). A replay is `(seed, log)`, and the log now carries a tick stamp per command.

The exploits real time could create, and the answers:

1. **Banking a count.** An order naming a count computed when the player pressed, executed later against a different
   stack. Killed by resolving the share at execution (2.3).
2. **Arriving in the past.** A command naming an earlier tick to have its march start sooner. Refused by
   `validateCommand`, which knows the current tick.
3. **Settling twice.** Two commands in one second that both try to settle. The settlement is keyed to the clock in the
   state, once per settlement, so the second attempt finds nothing to do.
4. **Redirecting a march to dodge a defence.** A march cannot be redirected; it can only be cancelled, and its men then
   stand where they stopped (2.4).
5. **Pausing to think.** Closed by construction: there is no pause to press. The play screen has no time control of any
   kind, so the clock cannot be stopped to buy thinking time, and there is no such state for a log line to carry. When
   the page is not visible the clock simply does not advance, because the loop is driven by the page's own frames: that
   is not a player-facing pause and it is not a cheat surface, it is what happens when a phone takes a call, and no
   pause button is needed to solve a problem that does not exist.

### 2.7 (Q7) How the game stays performant on a phone

The measurements in 1 answer this, and in an unexpected direction: the simulation is not the problem, the drawing is.

- **The simulation.** 79.5 µs per command applied, and a player issues a handful of commands a second rather than the
  AI's 43.6 a step. At 10 ticks a second with a few commands in each, the simulation costs a fraction of a millisecond
  a tick. The AI's 43.6 commands a step spread over 300 ticks is 0.15 commands a tick.
- **The drawing.** One full redraw is 182 KB and about 19 ms at 393x852 (corrected above; the plan's 42.9 ms and
  216,174 bytes were the harness's end-of-match board). Ten a second is 190 ms of work every second on one core, which
  is not a phone budget. So the page draws only what changed: the map layer when ownership or a
  march changes (a dirty flag the simulation sets), the HUD once a second, and the drawn state built once per change
  rather than once per frame.
- **The budget the plan sets**: 10 ticks a second of simulation, at most 4 map redraws a second (172 ms of work a
  second), and one HUD redraw a second. None of these is a control the player gets: the tick rate and the redraw budget
  are constants in the page, not settings, so nothing here reintroduces a speed control by the back door.
- **The fallback if that is still too slow on his phone**: draw the ownership layer as one path per nation instead of
  432 hexes, which is where the 216 KB comes from (roughly 500 bytes a tile). It changes `render/scene.mjs` and is not
  in this plan's count.
- **What decides it is his phone, not this document**, and that is stage 6 with its own tests and its own rollback (6).

## 3. The cost, counted

Counted from the tree as it stands, with the command that produces each number.

| what | count | the command that produces it |
| --- | --- | --- |
| source modules in the tree | 29 as written, **31 on 2026-12-07 22:15** | `find src -name '*.mjs' \| wc -l` |
| lines in `src/core` | 2543 | `wc -l src/core/*.mjs \| tail -1` |
| lines in all of `src` | 5030 | `find src -name '*.mjs' -exec wc -l {} + \| tail -1` |
| **source modules the change touches** | **11** (9 existing, 2 new) | see below |
| demo files | 1 | `demo/build.mjs`, because the page's tail becomes a loop |
| test files in the tree | 52 as written, **62 on 2026-12-07 22:15** | `find tests -name '*.test.mjs' \| wc -l` |
| **test files that import a touched module** | **26** | `git grep -l -E "(simulation\|match\|ai\|commands\|commandlog\|army\|economy\|snapshot\|screen)\.mjs" -- tests \| wc -l` |
| test files that import none of them, and must pass unchanged | 26 | the same list, taken off the 52 |
| **existing criteria re-baselined** | **14**, of 42 in the 8 files that own them | `node agents/muse/evidence/t021-criteria.mjs` |

The eleven source modules:

| file | why it is in the set | stage |
| --- | --- | --- |
| `src/core/clock.mjs` (new) | the tick, the settlement window, march arrivals | 1 |
| `src/core/march.mjs` (new) | the path, the hops, the halt, the cancel | 4 |
| `src/core/simulation.mjs` | `advance`, the settlement, marches in the state | 1, 4 |
| `src/core/economy.mjs` | the per-second rate and the remainder carry | 1, 2 |
| `src/core/army.mjs` | the share resolved at execution, the muster and the spill | 2, 3 |
| `src/core/commands.mjs` | `share`, `at`, `muster` and `cancel` in the command shape, the log line | 2, 3, 4 |
| `src/core/commandlog.mjs` | the log line round-trips with a tick stamp and a share | 3 |
| `src/core/match.mjs` | the harness's loop and its limit become the clock | 5 |
| `src/core/ai.mjs` | the decision cadence and the muster point | 2, 5 |
| `src/ui/screen.mjs` | the page's loop, and no time control on the play screen | 5 |
| `src/ui/snapshot.mjs` | the card's forecast per second, the stack and the march on the map | 2, 4 |

Revision 1 counted 10. Revision 2 counts 11 because the owner's second condition (the path, the halt, the cancel) is
real work and gets its own module rather than another hundred lines inside `army.mjs`. That is the count responding to
his conditions, not a rounding.

The first eight of the eleven are the eight files that reference the tick, the settlement or the step today:

```
git grep -l -E "\.tick|stepEconomy|end-step|\bstep\(" -- src     # 8 files
```

`src/core/army.mjs` is the ninth because it owns the share and the muster and holds no tick reference today, and
`clock.mjs` and `march.mjs` are the new two.

The 14 re-baselined criteria, by task and letter, with the reason each moves: T-003 A6 and A10, T-011 A1 and A3,
T-013 A3 and A4, T-014 A2 and A6, T-015 A1, A2 and A3, T-016 A4, T-017b A2, T-018 A2. The script prints each with its
reason and fails if any name does not exist in its file.

What this count does not cover, said out loud: interception (2.5), the ownership layer drawn as one path per nation
(2.7), terrain slowing a march (2.4), and anything the owner adds after seeing a march. The count is of the six stages
as written; if a stage is dropped the count falls with it.

## 4. What the owner will see: the demonstration

The owner does not get a table, he gets a state. The demonstration is the harness's own match, drawn by the screen the
page draws, with the three rules measured on it:

```
node agents/muse/evidence/t021-share-and-clock.mjs
google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=393,852 \
  --screenshot=/tmp/t021-render/state-393.png /tmp/t021-render/state-393.html
```

The image (`t021-state-393.png`) is tick 12 of the match at 393x852: the map, the two nations, the card, and the card's
ARMY 86. What it shows is the gap:

- **The 86 men are in 20 stacks** on 20 tiles, and **not one of them is drawn on the map**. Today a player cannot see a
  force, let alone a moving one.
- **Half of those stacks cannot be halved.** At 50%, 660 of the 1065 stack observations over the match are not a whole
  number of men, and 268 of them would floor to nothing. There is no way to say "half" to this engine: a `move` naming a
  share is refused as malformed today, and so is a move naming half a man. Both refusals are printed by the script,
  from the engine's own `validateCommand`.
- **The clock is a step.** Two settlements a step, at 30 second intervals, and nothing between them. Gold is 393.7 a
  step on average, 13.12 a second, and a per-second rate that dropped its remainder would lose 21.9 gold over the
  match, 4.2% of it.
- **Growth is recruit only.** Every one of the 274 men the nation holds at the end of the match was bought with a
  `recruit` command. No rule lets ground and income raise men.

The next demonstration is stage 4's, and it is the one he asked for before judging the pace: **a force marching at
several distances while another force defends**, drawn at the phone's viewport, with the arrival ticks and the fight's
inputs printed beside it.

## 5. What we keep, and what we do not copy

Kept, and this plan touches none of it: the hex grid and its six neighbours; the map generator; ownership and the
expansion cost with terrain and distance; supply; the fight formula with terrain, engineers, supply and experience; the
twelve buildings; the eight resources and the ledger; the AI nation; determinism; the replay; and `demo/index.html` as
the primary run-and-test build.

Not copied from the two games, with the reason:

- **Not their grid.** Land tiles and squares are the owner's own ruling to refuse: the feel comes from three rules, not
  from the shape of a tile, and hex is the better grid for a front. His reopen clause stands: he reopens it, not the
  implementer, when he sees the movement working.
- **Not their scope.** Accounts, lobbies, leaderboards, profiles, game modes, achievements, match history and spectator
  are the shape of the finished project and none of them is a task.
- **Not their monetisation.** Nothing in this arc sells anything.
- **No map editor.** Settled: the development side makes the maps and the player chooses among them. The design
  document now says so in its own section, and no other part of it describes an editor.

What is ours on top of them: the wider layers (T-022), drawing on the map (T-023), occupation and administration.

## 6. The stages, how each is tested, and the rollback

Six stages, each landing on its own round with its own gate run, and none called released before the owner has tried it
on his phone. The order is the requester's: the engine first, and T-021 is not one huge rewrite.

**Stage 1, the clock, with nothing else changed.** `clock.mjs`, `advance`, commands stamped with `at`, the settlement
still at the step boundary. **The test the owner asked for**: for each of the harness's four measured seeds, the log
the engine records today is replayed through stage 1 and the state is asserted byte-identical **at every one of the 40
step boundaries**, not only at the end. If the states agree at every boundary then every affordability decision the AI
made was made against the same money at the same moment, which is the purchasing-power question he raised, and the
outcome, the end step and the ground each nation holds are identical as a consequence rather than as a hope.
Rollback: `step()` keeps its signature and behaviour, so deleting the clock and the call restores today's engine; no
log format changes in this stage.

**Stage 2, growth and the per-second settlement.** The muster, the spill, the capacity, the gold gate, the AI's muster
point, and the settlement moving onto the second. **The test**: the four seeds again, whole matches, and this time the
comparison is allowed to differ. What is printed is each seed's outcome, end step and ground before and after, and
any difference is **reported, not tuned away**; plus the rule's own tests: the rate is tiles over 300 with an integer
remainder that loses no man over 1000 seconds, the spill fills the centre and then the next tile outward in the fixed
order, the capacity holds at three a tile, a nation with no gold raises nothing, and a measured match whose army grows
without a single `recruit` command. Rollback: the muster is additive state; with `TILE_SECONDS_PER_MAN` unset the rule
does nothing, and the settlement can be returned to the step boundary by one call site.

**Stage 3, the share.** `share` in the command, the resolution at execution, the log line. **Tests**: 25, 50, 75 and
100 per cent of stacks of 1 to 8 men, each against the number worked out by hand in the test; the floor of one and the
stack of one; a line carrying both a count and a share refused; a round trip through `commandLine` and
`parseCommandLine` unchanged. Rollback: this is the stage that changes the log format, so it is the one that cannot be
undone for logs already written. The format is versioned in the line and `parseLog` refuses a line it does not
understand rather than guessing.

**Stage 4, the march.** `march.mjs`, the path, the hops, the halt, the cancel, the drawn mark, and the demonstration
the owner asked for: a force marching at several distances while another force defends. **Tests**: a march arrives at
`departTick + hops * 300 / speed` for each of the eight types; it stands on the middle tile at the middle tick; a path
through enemy ground is refused with a reason; an ownership change mid-march halts it where it stands and it fights
nobody; a cancel leaves the men on the tile they reached; two arrivals on one tick resolve in the stated order; the
fight at the destination gives the same result `resolveFight` gives today for the same inputs; the drawn mark exists at
the phone's viewport and carries its count. Rollback: marches are additive state, and the teleporting `move` path is
still in the module, so a stage-4 revert is a flag rather than a rewrite.

**Stage 5, the page and the AI's cadence.** The loop, the HUD once a second, the map on a dirty flag, and the AI
deciding every 30 ticks. There is no time control on the play screen: no pause, no speed, no turn counter, no end-turn.
**Tests**: 60 seconds of page time advance 600 ticks; the drawn page carries no turn counter, no end-turn and no play,
pause, fast-forward or speed control, so the tick can only advance from the loop's own frames; the drawn state at a
tick equals the simulation's state at that tick; a redraw happens only when the dirty flag is set; and the four seeds
again, whole matches, with any change from the step-per-decision cadence printed rather than absorbed. When the page is
not visible the clock does not advance, because the loop is driven by the page's own frames; that is not a pause and it
is not a cheat surface, it is what happens when a phone takes a call.
Rollback: the page's previous tail draws one state and stops, restored by not calling the loop.

**Stage 6, the device.** Not a preference: the stage where the drawing is measured on the owner's phone. **Tests**:
the redraw time, the ticks a second actually achieved, and the frame the page holds, recorded from his device into the
stage's evidence, at 393x852 and at 844x390, with the same numbers from the desktop beside them so the gap is visible.
The stage does not close on a desktop number. **Rollback**: if his phone cannot hold the budget, the fallback in 2.7
(one path per nation instead of 432 hexes) is the change, and it is a stage-6 change with its own gate, not a silent
retune.

The arc's own rollback: because `step()` keeps its meaning and no balance number moves, the whole arc can be turned off
by not driving `advance` from the page. That is the property the owner asked for when he said a plan has to be
reversible, and it is why the design keeps `step` rather than replacing it.

## 7. The risk, and the phone estimate

Risks, each with the thing that would show it early rather than late:

1. **The clock breaks the replay.** A simulation that reads the wall clock diverges, and it shows up as a byte
   difference in a replay, not as a wrong number on a screen. Caught by the per-boundary replay test on every stage.
2. **The drawing is the real cost, not the engine.** About 19 ms for one redraw against 3.65 ms for a whole step of 44
   commands. Caught by measuring the redraw before any march is drawn, and by stage 6.
3. **Balance drifts although no number moved.** Settlement timing and a decision cadence change who can afford what.
   Caught by the four-seed whole-match comparison in stages 1, 2 and 5, with differences printed rather than tuned.
4. **The arc is six rounds of a two-agent loop.** Weeks of loop time at the current round length, not one round, and
   T-017's renders and T-018's churn work come first in the queue.
5. **The dials are guesses about taste.** `MARCH_TICKS_PER_HEX` and `TILE_SECONDS_PER_MAN` are one constant each, held
   at 300 and 300 as starting points, and the owner judges both after watching a march and a defence.

The phone estimate: the simulation is not the risk (a fraction of a millisecond a tick), the drawing is (about 19 ms a
redraw, so at most four a second), and the number that decides whether this works on his phone is a measurement on his
phone, which is stage 6.

## 8. What runs locally today, and what a server would add

**The owner's position, recorded in his terms.** Single player stays fully local, with the AI running locally. When
multiplayer is actually built, he wants server-authoritative: the server owns time, economy, army, ownership and
combat; the client sends orders and draws the state; determinism, the seed and the command log are kept for replay and
verification. Nothing server-side now, and no multiplayer requirement may touch local play.

**Where that meets the standing decision.** D-006 says the page opens from a phone's file manager with no server at
all. Both hold today, because there is no multiplayer. The plan resolves neither by introducing a server nor by
pretending the question is not there. Its commitment is negative and kept in every stage: nothing in the arc weakens
determinism, the seed or the log, because those three are what the authoritative version would be built on. The server
itself is his decision, at the point multiplayer is real.

## 9. His four questions

**Are the calculations sane?** They are derived from measured numbers rather than chosen. A step stays 30 seconds, so
no balance number moves. Income becomes a rate over 30 seconds with a remainder, because without it 4.2% of the match's
gold is lost. A share is resolved against the stack it meets, with a floor of one because 268 of 1065 stack
observations would otherwise send nothing at 50%. Growth is one man per 300 tile-seconds spilling outward from one
muster point, capped at three a tile, which at the measured 258 tiles is a rate of 0.86 men a second and a capacity of
774 men while gold pays for about 394: gold binds first, and the capacity is a backstop.

**Is the movement actually implementable?** A path of at most the unit's speed in hexes over the mover's own ground,
one hop every `300 / speed` ticks, a halt rule for an ownership change, a cancel, and today's fight called on arrival.
`combat.mjs` does not change. Five of the eleven touched modules are for movement, and the hardest part of it is the
drawing, which is measured and budgeted rather than assumed.

**Will it give the feel of the two games?** The feel is made of four things and this arc has all four: nobody waits for
a turn, a force is sent as a share, ground and income raise men without a click, and a force is visible on its way.
What it deliberately does not have yet is interception, air, sea, occupation (T-022) and drawing on the map (T-023). A
player who knows the two games will know what to do with the first three; the depth arrives after.

**Are there decisions that would force a rebuild later?** 10 names them, and the largest is the log format, which
changes once, in stage 3. Everything else is additive or a constant.

## 10. The irreversible choices, named

1. **The log line's shape** (a tick stamp and a share). A log written before stage 3 cannot be read after it. The
   format is versioned in the line and `parseLog` refuses rather than guesses.
2. **`end-step` leaves the player's command set.** It stays valid in the engine, so the harness and the existing
   scenarios keep it.
3. **`TICKS_PER_SECOND = 10` and `TICKS_PER_STEP = 300`.** Changing either later re-baselines every rate in the tree,
   so both live in one module and are named in the record.
4. **`state.marches` and `state.muster` in the byte form.** Both are additive: a state with neither serialises as it
   does today, and T-011's A4 still holds because it names the tick, the buildings, the stocks and the units, all of
   which are still carried.

Not irreversible, and worth saying because it is why the plan is safe to approve: no balance number moves, no hex
system moves, the fight formula does not move, and the page is still the build.

## 11. What approval means, and what this revision asks for

The owner approved the direction and it is not permission to start. The five conditions he set before any engine file
moves are answered in 2.2, 2.4, 6 (stages 1, 2 and 6) and, for the fifth, done before this revision: the plan is
findable from `docs/design/README.md`, every Map Editor reference is gone from the design document (its section 16 now
states that the development side makes the maps and the player chooses), the root `README.md` describes what exists
today and marks the real-time arc as a plan, and D-005 remains as the decision that cancelled the editor.

What this revision asks for now:

1. His reading of the five answers, and the requester's reading beside it.
2. His word that the arc may start at stage 1, and only stage 1.
3. The pace and muster dials stay at 300 and 300 until he has watched a march and a defence; the stage-4 demonstration
   is what he judges them on.
4. The server decision, when multiplayer is real, not before.

Until that word arrives, no file under `src/` or `tests/` moves for this arc. T-017's renders come first regardless of
when it arrives.
