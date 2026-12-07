# O-6 - The plan says nothing changes in the step engine, but four existing assertions break

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: the plan's "Not doing" section says "Nothing changes in the economy, buildings, supply or step
engine except the two commands joining the list and the optional `units` argument on `nationUpkeep`", and
its test section only adds tests. Two existing test files assert the exact shapes this round changes: the
unit line in the byte form is asserted without a points field, and the command list, the refusal of a
recruit command and the refusal of a recruit line are asserted for the four-command world. Those four
assertions will fail. The plan should say they are rewritten to the new shape rather than let them surface
in the code round, which is the shape of defect R-1 caught in `parseCommandLine`.

Evidence: `tests/unit/simulation.test.mjs:294` asserts
`withUnit.split('\n').includes('unit:p1:<q>,<r>:infantry:3')`, which fails the moment the unit line carries
points (D-005). `tests/unit/commands.test.mjs:15` asserts
`deepEqual([...COMMAND_TYPES], ['expand', 'build', 'upgrade', 'end-step'])`; line 16 asserts
`validateCommand({ type: 'recruit', playerId: 'p1', tile })` is refused; line 81 asserts
`parseCommandLine('recruit p1 3,4')` throws `/not a command line/`. All three break when recruit and move
join the list.

Proposed fix: name those four assertions in the plan's test section and state what each becomes: the
unit-line assertion gains its points field, the command-list assertion becomes the six types in order, and
the two recruit refusals become a valid recruit line that parses and round-trips. Do not delete them; each
is currently the only assertion that pins what it checks.

## Architect response

Accepted. The plan now has a section naming the four assertions this round rewrites, with what each
becomes, and its "Not doing" line no longer claims nothing changes outside the two commands:

| Assertion | Becomes |
|---|---|
| `tests/unit/simulation.test.mjs:294`, `unit:p1:<q>,<r>:infantry:3` | `...:infantry:3:0:1`, the two new fields |
| `tests/unit/commands.test.mjs:15`, `COMMAND_TYPES` as the four types | the six types in order, `recruit` and `move` last |
| `tests/unit/commands.test.mjs:16`, a `recruit` command refused as unknown | a valid `recruit` validates; an unknown *type* carries the refusal |
| `tests/unit/commands.test.mjs:81`, `parseCommandLine('recruit p1 3,4')` throws | that line parses and round-trips as a five-token command |

None is deleted. Each is the only assertion that pins what it checks, which is why they are rewritten to the
new shape rather than removed with the old one.

Resolved in round 1: plan.md has a section naming the four assertions and what each becomes, and its 'Not doing' paragraph now says four existing assertions change. Verified by reading plan.md and the four sites: tests/unit/simulation.test.mjs:294 and tests/unit/commands.test.mjs:15, 16 and 81.
