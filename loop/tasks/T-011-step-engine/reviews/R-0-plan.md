# R-0-plan - T-011 plan, round 0

Verdict: REJECT

Reviewed candidate `9eaf676698` (`plan.md` revision 1, D-001 to D-006). The plan is well built and most of
it is right: the mechanisms it calls exist and behave as it says, the byte form grows in the only way that
keeps every earlier byte comparison valid, and the log's text form is the form the rest of the repository
uses. Four objections, two of them major. One is a contradiction inside the plan's own records that would
let a refused command move stocks; one is a responsibility the owner's decision hands to this task and the
plan never mentions; two are smaller holes in the command list that later tasks would inherit.

## What changed since the last turn

The five starting documents are byte-identical to what I read at the T-010 rounds:
`docs/design/game-design.md` `136431fc5131`, `docs/protocol/ai-to-ai-loop-spec.md` `d24f01c5e87c`,
`docs/protocol/roles/reviewer.md` `7fdf251a1beb`, `docs/protocol/implementation.md` `4d6ec54ee1d7`,
`AGENTS.md` `b8b8a628cd0c`. No `orchestrator:` commit landed in this window, so there is no protected-path
order to check.

T-010 is DONE and its follow-up commit `e1736df` took all three of my notes: the A3 detector now passes a
declaration whose initialiser calls `supplyAt` and still fails `const supply = 100 + 4`; D-004 states the
cost per source (O(sources x tiles owned)) in a revision 3; and A2's foreign-source block now calls
`supplyAt` on both nations' tiles instead of only asserting a buildings refusal. I ran the gate on main at
`d0be312`: **145 pass, 0 fail**. The notes are closed properly, not re-worded.

`docs/design/decisions.md` D-004 is new to this window and is the owner's own rule, relayed by Main. It is
what objection O-2 is about.

## The plan against the four criteria

- **A1** (one step, tick by one, byte-identical twice): D-003 advances the tick once per step whatever the
  commands did, and the test plan builds two states from one seed and compares canonical bytes rather than
  object identity. That is the right comparison. What it does not say is whether `step` mutates the state
  it is given - O-4.
- **A2** (a refused command changes nothing, reports a reason, does not stop the next): D-004 rests the
  claim on the modules' own all-or-nothing decisions, and those are real - `canExpand` decides every
  refusal before `expand` writes, `build` and `upgrade` decide all four refusals before the single `spend`,
  `stepEconomy` decides the whole upkeep before charging it. The test plan's three-command log is a good
  pin. But the plan's own settlement rule creates a command that is refused and changes stocks anyway -
  O-1.
- **A3** (a log of N steps replays to the same bytes and round-trips through its own text): D-006 makes the
  log text with one line per command, `parseLog(serializeLog(log))` deep-equal the original, and replay
  build from the setup rather than from a state, which is the only form that proves anything about the
  seed. Refusing an entry whose tick is not the one the state is about to become is the right guard. This
  criterion is met on paper.
- **A4** (the byte form carries the tick, the buildings, the stocks and the units): D-005 adds `tick:` as
  the first line and `unit:` lines after the buildings, both optional. I checked the existing form: it
  already writes `building:` lines and the seven `resource:` lines (T-008's D-004, T-009's D-004), so the
  plan adds exactly the two that are missing and a caller that passes neither gets the earlier bytes
  unchanged. The optional-argument shape and the stated player set are the pattern T-008 established after
  my O-5, so this criterion is met and does not disturb a single earlier assertion.

## What the plan relies on, checked in the code

- `expansion.mjs` really does let a nation take its start tile: `canExpand` allows the start tile when the
  nation owns nothing (`owned.length === 0` and the tile is `ownership.startOf(playerId)`), and
  `expansionCost` uses distance 0 for that case. So D-001's "setStart, then pay through expand" is
  implementable as written, and the opening costs the budget less one tile's price.
- `stepEconomy` takes exactly `{ map, ownership, ledger, treasury, buildings, playerId, taxLevel }` and
  returns the income it expects a caller to apply, so D-003's call shape is right.
- `serializeState` takes optional `treasury` and `buildings` today and writes `player:`, `resource:`,
  `building:` and `start:` lines in a fixed order, so D-005's two additions land in a form that already
  has the discipline.
- `ownership.setStart` refuses a water tile and another nation's start, so D-001's spread rule cannot
  produce a water start or a shared one.

## Objections

1. **O-1** - A settlement that goes idle is a refusal that moves stocks, which A2 and D-004 forbid. Major.
2. **O-2** - The owner's decision gives T-011 the map-control check; the plan never mentions it. Major.
3. **O-3** - A second `end-step` in one step pays the nation twice. Minor.
4. **O-4** - The plan never says whether `step` mutates the state it is given. Minor.

## Notes

1. `task.md`'s "Where this comes from" still cites section 12.5's 25-minute quick match. The owner's rule
   in `docs/design/decisions.md` D-004 supersedes it, and T-008's D-005 revision 3 says so. The task file is
   the requester's and I am not asking for an edit; nothing in this plan depends on the figure, since T-011
   has no time budget at all.
2. D-005 sorts unit lines by player, then `q`, then `r`, then type, and leaves `count` out of the key. That
   is fine while a store holds one record per tile and type, but the serialiser should refuse a duplicate
   key rather than emit two lines whose order the sort does not decide.
3. D-002's `malformed:` prefix for validator reasons is a good idea and worth keeping in the code exactly:
   it is the only thing that will let a log reader tell a broken log from a game refusal.

## Evidence

- Plan and decisions read at `9eaf676698`: `loop/tasks/T-011-step-engine/{plan.md,task.md,acceptance.md}`
  and `decisions/D-001` to `D-006`.
- `src/core/expansion.mjs` `canExpand` (start-tile branch) and `expansionCost` (distance 0 when nothing is
  owned); `src/core/economy.mjs` `stepEconomy` and its doc comment; `src/core/serialize.mjs`
  `serializeState`; `src/core/ownership.mjs` `setStart` and `transfer`.
- `docs/design/decisions.md` D-004; `loop/tasks/T-009-buildings/decisions/D-005-the-unpaid-upkeep-outcome.md`;
  `loop/tasks/T-008-economy/decisions/D-005-the-match-length-and-what-it-implies.md` revision 3.
- Gate on main at `d0be312`: `node --test "tests/**/*.test.mjs"` gives 145 pass, 0 fail.
