# T-013 plan - one AI nation that can play a whole match

Revision 3, 2026-12-07. Sixth task of RUN-002, and the first consumer of every rule before it.
Candidate worktree `.worktrees/architect`.

Revision 3 answers R-0-plan's six objections in the record each one names: the harness now decides the two
nations in order and passes the step's pending orders to `decide` (D-002, D-004, O-1), the undefended-tile
ruling is folded in as decided rather than as a question (D-007, O-2), the harness call no longer passes a
tax level `createState` does not take (D-004, O-3), the step limit is justified from the land rush measured
at the harness's own budget (D-004, O-4), each probe row prints the invocation that reproduces it (D-001,
O-5), and the plan says two probe scripts because the branch carries two (O-6).

Revision 2 folds in the requester's ruling of this afternoon: a move onto an undefended enemy tile takes
it, with no fight and no casualties (D-007). The ruling closes the one hole that could have made A3
unreachable, so the harness's decision predicate no longer needs the frozen-nation fallback revision 1
carried for it, and the policy attacks an undefended tile like any other target.

## What the task asks for

One deterministic policy that, each step, reads the state and returns a command list for its nation,
plus a harness that runs two of them under T-011's engine to a decided outcome and reproduces the same
bytes from the same seed. Four criteria: same state and seed give a byte-identical command list; every
command is legal over a match of the harness's length; AI against AI decides inside the step limit on
the demo map, with the same seed reproducing the final state and a different seed giving a different
match; and over a match the nation grows while its treasury never goes negative.

## The real question

The requester's model of a match is D-004's: no fixed clock, it ends on map control or a peace vote,
eight to ten minutes typical, and a step is thirty seconds, so sixteen to twenty steps. An opponent
that only expands does not end anything - it fills the map and then stands still. So the plan has to
say what the AI does every step, and what it does when it is losing, argued from those rules. That is
what this document is for; the code is the easy part.

## What the rules already give me

| Rule | Source | What it means for a policy |
|---|---|---|
| A match ends when one nation owns every land tile, or a nation has neither units nor income | D-004 (owner), T-011's D-007 `mapController` | Winning means taking the enemy's tiles, not out-expanding him. The map's 400 land tiles are the scoreboard. |
| A step is 30 s, a typical match 16-20 steps | D-004, T-008's D-005 | The policy gets about twenty decisions per nation. Anything that needs thirty steps of setup loses. |
| `expand` costs gold that rises with distance from your own territory | T-008's D-005 | Land is cheap at the start and expensive at the rim. The opening is a land rush; the rim is not worth buying. |
| A unit costs 25 gold to raise and 1 gold a step to keep | T-012's D-001, T-008's D-005 | An army is a bill, not an asset. 765 units on 642 gold of income is a nation that cannot pay its own settlement (measured below). |
| A tile compounds: it produces every step, for ever, and costs nothing to hold | T-008's D-005, D-004 | Land before men, in that order, except for the men needed to take land from someone who has it. |
| A move onto an enemy tile at distance 1 is an attack; a fight needs a defender with units | T-012's D-007, D-006 | Capture is the only cheap way to gain tiles late: it costs no gold. But an undefended tile is a hole (below). |
| The engine refuses a settlement a nation cannot pay | T-008's D-004 | A nation that is refused its settlement never earns again. Bankruptcy is a loss condition the policy must never enter. |

## What I measured before writing any of it

Two probe scripts under `evidence/`, both runnable, both on the demo map (24 x 18, seed 7, two nations,
medium tax). They exist because the plan's claims about pace are cheap to check and expensive to be
wrong about. Every number below is printed by the script named beside it, and each script prints the
invocation it was run with, so a row can be reproduced rather than guessed.

**`probe-opening.mjs` - what a step of expansion is worth, and what a match of expansion alone does.**

| Starting budget | Tiles after step 1 (p1 / p2) | Refusals in step 1 |
|---|---|---|
| 10 | 3 / 1 | 0 |
| 150 | 44 / 37 | 0 |
| 400 | 111 / 62 | 45 |
| 1000 | 236 / 12 | 229 |
| 4000 | 399 / 1 | 398 |

Two facts come out of this table. A start of 150 gold buys each nation a real territory in one step, so
the harness can begin with a match rather than with a footrace for the first tile. And the refusals at
400 and above are the two nations planning the same tiles off the same unprojected state: **legality
cannot be decided against the state as it stands, only against the state as the earlier orders will
leave it** (D-002).

The same script then plays an expansion-only nation for twenty steps at two budgets. At budget 400 the map
is full by step 6 (p1 234, p2 166, seven unowned land tiles at step 5, none at step 6). At the harness's own
budget of 150 it is full by step 8, which is the number the step limit is justified from (O-4). In both
cases nothing happens after the fill: zero units, `controller null` to step 20. Expansion alone never
decides a match. This is the requester's point, measured.

**`probe-policy.mjs` - what a policy that spends, marches and fights actually does.**

A crude version of the ladder below, with every command validated on a scratch copy of the state before
it is issued:

| Run | Result at step 30 | Refusals |
|---|---|---|
| `node .../probe-policy.mjs 150 0` | p1 397 tiles, p2 3, `controller null`, p1 0 units | 2, both `p2 has 1 gold, cannot pay 2` |
| `node .../probe-policy.mjs 150 100` | p1 11 tiles, p2 9, `controller null` | 0 |
| `node .../probe-policy.mjs 150 200` | p1 1 tile, p2 1, 16 refusals | 16 |

The second argument is the reserve the policy refuses to spend on land, in gold, so the three rows are one
policy at three settings rather than three scripts. The first row is "spend everything on land", which is
what a nation with no reserve does.

Three findings, and each one is a rung of the ladder:

1. **The spend order decides the match.** Expanding before recruiting took one nation to 397 of 400
   land tiles by step 21. The earlier draft recruited first and stalled at about seven tiles because
   the men ate the coins the tiles needed.
2. **A fixed coin reserve is the wrong instrument.** At 100 it blocks expansion almost completely
   (eleven tiles); at 200 it blocks it entirely and both nations sit on one tile with five men each,
   unable to pay for them. A small nation's income is small, so a threshold in coins strangles exactly
   the nation that needs to grow. The reserve has to be a share of income and a floor on the army, not
   a number in the treasury.
3. **Two refusals are not the AI's fault, and one of them is fatal.** Both were the economy refusing a
   bankrupt nation's settlement. A nation refused its settlement never earns again: p2 sat on four
   tiles with one gold from step 3 to step 30. Bankruptcy freezes a nation, so the policy must never
   enter it (D-006), and the harness's decision predicate must be able to see the freeze.

The crude policy does not decide a match, and the plan says so rather than claiming otherwise. It never
fought, because a nation that spends everything on land has no army to fight with, and the last three
enemy tiles could not be attacked at all: they held no units, and a fight needs a defender. That is the
hole the requester's ruling closes (D-007): a tile with nobody on it is a walk-in, so the implemented
policy takes those tiles and the match can be decided.

## The policy

One function, `decide(state, playerId, seed, pending)`, returning a command list: the state, the nation,
the match seed, and the orders the nations before it have already committed this step. It clones the state,
applies `pending` to the clone, and validates each command it decides against that clone, so the second
nation never issues a command the first nation has already made illegal (D-002, O-1). Six rungs, in this
order, each rung spending what the rung above it left. The order is the argument: it is what the measurements above
say pays, not what is easiest to write.

**1. Settle, if the treasury can pay for it** (D-006). `end-step` for the nation, but only when
`balance >= upkeep`. The engine refuses a settlement it cannot pay and a refused settlement is a nation
that never earns again. If the treasury cannot pay, the policy disbands nothing (there is no such
command) and instead spends nothing this step, so the next settlement can be paid: land is already
producing, and a step with no spending is a step the nation survives.

**2. Fight, where the odds are mine.** For every stack adjacent to an enemy tile, compute the engine's
own power for the attack and for the defence - `B x T x S x E`, read from the real units, the real
terrain and the real supply, never an assumed strength - and attack where `P_attack >= 1.5 x P_defend`
(D-005 fixes the margin and why), and a tile with no units on it is not a fight at all: the group walks
in and takes it (D-007), so the margin only applies where there is a defender to beat. Order the attacks
by what the tile is worth: a tile that is the
enemy's last connection to his other tiles first, then the cheapest defender, then the one nearest my
own territory. A captured tile is the only way to gain land that costs no gold, and it denies the enemy
production at the same time.

**3. Take free land, while it is cheap.** Expand cheapest first, tie-broken by the tile that closes the
distance to the enemy's territory (D-001). Stop when the next tile costs more than the share of this
step's income the land budget allows, because the rim of a full map is not worth the gold.

**4. Build, when the surplus is idle.** One building on a tile that produces the resource the nation is
short of, only when the treasury has more than the next two steps of upkeep. T-009's buildings are the
only way to raise a yield without taking land, and the crude policy never built anything, which is why
its income at 397 tiles was still only 642 gold.

**5. Recruit, to the army the front needs and the income can keep.** The target is what it takes to
attack the strongest enemy stack within reach at the margin; the cap is what the income can keep at 1
gold a unit a step, with the land budget and the buildings paid first. Recruit on the owned tile nearest
the enemy, because a man recruited at home walks to the front and a man recruited at the front fights
this step.

**6. March, with what is left over.** Move surplus stacks along owned tiles toward the enemy's nearest
tile, joining stacks where they meet, until one stack per front is big enough to attack at the margin.
Marching is what makes rung 2 reachable: an army that stays home never finds a fight.

## What it does when it is losing (D-005)

Losing is fewer tiles and less income than the other nation, and the policy notices it the same way it
notices anything else: by counting.

- It stops buying expensive land and buys men instead, because a nation that is behind on land cannot
  win the land race and can still take tiles off the leader.
- It masses on the highest terrain it owns near the enemy - mountains are 145 defence against 55 attack
  (T-012's D-003), which is the one place a smaller army wins - and it attacks only at the margin, so
  it never trades a stack for nothing.
- It puts engineers on the tile it is holding: ten defence each, capped at thirty (T-012's D-001), the
  cheapest defence in the game.
- It keeps settling, because income is the only way back, and it never spends into a settlement it
  cannot pay.
- It does not surrender. This build has no surrender command (T-011's D-007 puts the end-of-match screen
  in T-014), so the losing AI's job is to deny the map: hold terrain, make the leader pay for every
  tile, and keep enough income that the match is decided by a fight rather than by a freeze. That is
  also what makes the harness's decision predicate work, since a frozen nation is not a decided match.

## How legality is guaranteed (D-002)

The AI validates each command against a scratch copy of the state before it issues it: clone the state,
apply the commands already planned this step, ask the engine to apply the candidate, and keep it only if
the engine accepts it. So "every command is legal" is true by construction rather than by care. The
clone is `cloneState`, built from the modules the engine already publishes; the oracle is the engine's
own command handler, not a second copy of its rules.

The measured contrast is the plan's argument for it: planning against the unprojected state produced 45
refusals in one step at budget 400 (two nations buying the same tile), and validating against the
projected state produced 0 to 2 over a whole thirty-step match, with both of those the economy's
settlement refusal rather than a bad command.

## Determinism and the seed (D-003)

No clock, no `Math.random`, no dependence on map iteration order beyond the order the map itself
defines. Ties are broken by a generator seeded from `(seed, tick, playerId)`, so two nations in the same
step do not make the same choice and the same seed replays the same match. The harness runs the engine
with a fixed seed and compares the final bytes.

## The harness (D-004)

`runMatch({ seed, steps })`: `createState` on the demo map (24 x 18, seed 7, two nations, budget 150),
then one `step` per round in which the nations decide **in order**, each seeing the orders already
committed this step:

```js
const pending = [];
for (const playerId of ['p1', 'p2']) pending.push(...decide(state, playerId, seed, pending));
step({ state, commands: pending });
```

That loop is the harness's legality argument, not a detail of it: the second nation's `decide` receives the
first nation's commands in `pending` and applies them to its clone before it chooses, which is what makes
A2 reachable. Deciding both nations from the same state is the case `probe-opening.mjs` measures at 45
refusals in one step (O-1). `createState` takes no tax level: every nation starts at `DEFAULT_TAX`,
`'medium'`, in `state.taxLevels`, and a command changes it from there (O-3).

- **Budget 150** because it buys a real territory in one step (44 and 37 tiles, measured) instead of
  making the match a footrace for the first tile.
- **Step limit 40.** D-004's 16-20 steps assumes a match that starts with territory; this harness starts
  from one tile each, and the land rush alone runs to step 8 at the harness's own budget of 150 (measured:
  unowned land reaches 0 at step 8) and step 6 at budget 400. Forty is twenty minutes of game time, which
  is inside the owner's "eight to ten typical, fifteen for a balanced game" reading of a long match, and
  it is the number the criterion is measured against: the limit exists so a match has a deadline, not
  because a measured match needs forty steps.
- **Decided** means `mapController(state) !== null`, or a nation with no units and no income: the task's
  own two clauses. Revision 1 carried a third, frozen-nation fallback for the case where the last enemy
  tiles could not be taken at all; the requester's ruling (D-007) removes the need for it, because an
  undefended tile is now a walk-in.

## Decisions

| Record | Decision |
|---|---|
| D-001 | The spend ladder: land before men, men before marching, and the reserve is a share of income |
| D-002 | Legality by construction: validate on a clone advanced by this step's orders |
| D-003 | Determinism: seeded tie-breaks, no clock, no `Math.random` |
| D-004 | The harness: setup, budget 150, step limit 40, the decision predicate |
| D-005 | The attack margin, the terrain the losing side holds, and why it does not surrender |
| D-006 | Never bankrupt: the settlement invariant and the army cap |
| D-007 | An undefended enemy tile is taken (the requester's ruling), and the two notes R-1 left open |

## Test plan, against the four criteria

| Criterion | Test | What it would catch |
|---|---|---|
| A1 same state and seed give the same command list | `tests/unit/ai-determinism.test.mjs`: build a state, call `decide` twice, compare the two command lists byte for byte; then call it with a different seed and assert the lists differ somewhere over a match | a hidden clock, a `Math.random`, an iteration order that depends on insertion |
| A2 every command is legal over a match of the harness's length | `tests/unit/ai-legality.test.mjs`: play a full 40-step AI-vs-AI match and assert the engine refused no command from either nation, with the refusal list named in the failure message; plus a step built so both nations want the same tile, asserting the engine refuses neither because the second nation's `decide` sees the first's command in `pending` and takes a different tile | an order planned against stale state, a stack moved twice, a settlement a nation cannot pay, both nations planning from one unprojected state (O-1) |
| A3 AI against AI decides inside the limit, and the seed reproduces it | `tests/integration/ai-match.test.mjs`: run to a decision, assert it happened before the limit and print the step; run the same seed twice and compare the final bytes; run a second seed and assert the final bytes differ | a policy that only expands, a policy that freezes itself, a hidden nondeterminism |
| A4 the nation grows and the treasury never goes negative | same match test: assert the end tile count is greater than the start for both nations, and assert `balance >= 0` at every step for both | a policy that spends itself into a refused settlement, an army it cannot pay for |

Each test names the mutation that makes it fail: `decide` reading `Date.now()` breaks A1; dropping the
scratch validation breaks A2 on the second nation's expansion; removing the attack rung breaks A3 with
`controller null` at the limit; removing the army cap breaks A4 at the deficit.

## The two notes R-1 left open

Both are cleared in the records this round, in the record that made the claim, with a dated
Clarification section (D-007 below has the summary and the reason they are clarifications rather than
new work):

1. **T-012's D-007 does not say what happens to a move onto an enemy tile with no units on it.** The
   code refuses it, because D-006's fight needs a defender. That is the behaviour today; the plan
   records it and D-007 states what T-013 does about it.
2. **`parseUnitLine` has no caller in a load path.** T-012's D-005 claims a property about the byte
   form; the parser guards it and is tested directly, and the loader that would call it arrives with
   save and load, which no task in RUN-002 has yet. The clarification says so in D-005's own record
   instead of leaving the claim standing as if a load path used it.

## Risks, and what would change the design

- **The undefended tile, closed.** Revision 1 flagged that a tile with nobody on it could never change
  hands, which makes map control unreachable for a nation that can no longer raise men. The requester
  ruled on 2026-12-07 that the move takes such a tile with no fight (D-007), on the ground that his win
  condition is one nation owning every owned tile, so a tile nobody holds is a walk-in rather than a
  battle. The code round changes the move; the risk is a design note rather than an open question.
- **The step limit.** If the honest policy cannot decide inside forty steps on the demo map, the
  criterion gets a dated Clarifications section naming the measured step count and the reason, and the
  reviewer judges whether that is a clarification or a loosening. I will not move the number to fit a
  run.
- **The rim.** Expansion gets expensive away from home. If the AI cannot reach the enemy's territory
  before the cheap land runs out, rung 6 has to march further than the step limit allows, and the
  answer is a cheaper march (one stack, not many) rather than a longer limit.
