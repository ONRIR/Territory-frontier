# O-9 - The step's outcome reports the unit type where the command type belongs, for a recruit and for a join

Status: OPEN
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
