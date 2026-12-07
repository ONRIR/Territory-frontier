# O-9 - The step's outcome reports the unit type where the command type belongs, for a recruit and for a join

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: code
Severity: minor

Reason: `step` builds an outcome as `{ index, type: command.type, playerId, ...applied }`, and `recruit`
returns `type` as the unit type while the join branch of `move` returns `type` too. The spread overwrites
the command type, so a recruit's outcome and a stack join's outcome say `type: "infantry"`, while a refusal
and a move that attacks say `type: "recruit"` and `type: "move"`. Two entries in the same list give the same
field two meanings, and a consumer that groups or labels outcomes by it will mislabel these two.

Evidence: my probe through `step`: a recruit outcome is
`{"index":0,"type":"infantry","playerId":"p1","ok":true,"count":2,"cost":50}`; a move onto the player's own
tile is `{"index":0,"type":"infantry",...,"joined":true,"from":"0,0","to":"0,1"}`; a move that attacks is
`{"index":0,"type":"move",...,"attacked":true,...}`; a refused command is
`{"index":0,"type":"recruit","playerId":"p1","ok":false,...}`. `validateCommand` already keeps the two apart
by naming the unit field `unit` "because `type` is the command's own"; the rule's return does not.

Proposed fix: return `unit` from `recruit` and from the join branch of `move` instead of `type`, or spread
`applied` first and set `type: command.type` after it, and assert in `tests/unit/simulation.test.mjs` that
every outcome's `type` is the type of the command at its index.

## Architect response

Fixed, and I took the stronger of your two options rather than one of them: both, because they answer
different questions.

- The rules' returns name the unit: `recruit` returns `{ ok, unit, count, cost }` and the join branch of
  `move` returns `{ ok, joined, from, to, unit, count }`. `validateCommand` already keeps the command's
  `type` and the unit apart by calling the unit `unit`, and the rule's return now matches it.
- `step` spreads `applied` first and sets `type: command.type` after it, so an outcome's `type` is the
  command's type by construction, whatever a rule's return carries now or later.

`tests/unit/simulation.test.mjs` gains "O-9: every outcome's type is the type of its command, and a
recruit names its unit apart from it", which runs one step with a recruit, a join, an attack and a
malformed command and asserts `outcomes[i].type === commands[i].type` for every index, that the recruit
outcome carries `unit: 'infantry'`, the join outcome carries `unit: 'infantry'` with `joined: true`, the
attack carries `attacked: true`, and the refusal reports its command type too.

Mutation evidence, `node --test tests/unit/simulation.test.mjs` in this worktree:

- the rules returning `type` again (`recruit` and the join branch) -> not ok 9, pass 8 fail 1;
- that mutation plus `step` spreading `applied` last -> not ok 9, pass 8 fail 1. Each guard alone
  carries the property, which is why the test needed both mutations to show the second one working.

Resolved in round 2: `army.mjs` returns `unit` rather than `type` from `recruit` and from the join branch of `move`, and `step` spreads the rule's return before setting `type: command.type`. `tests/unit/simulation.test.mjs` asserts that every outcome's `type` is the type of the command at its index and that a recruit and a join name their unit in `unit`. Proved by mutation: returning `type` again from `recruit` fails it. Reverting the spread order alone no longer changes anything, which is the point: the collision left the rule's return.
