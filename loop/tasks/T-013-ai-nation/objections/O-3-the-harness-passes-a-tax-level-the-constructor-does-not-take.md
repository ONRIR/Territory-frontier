# O-3 - The harness passes a tax level that `createState` does not accept

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-004's setup is `createState({ width: 24, height: 18, seed: 7, players: ['p1','p2'], budget: 150,
tax: 'medium' })`. `createState` takes `{ width, height, seed, players, budget }` and nothing else; the tax
level is not a parameter but `DEFAULT_TAX = 'medium'` written per nation at creation. So the record claims to
fix a setting the call silently drops, and an implementer copying the block would believe the harness
controls the tax.

Evidence: `export function createState({ width, height, seed, players, budget })` at
`src/core/simulation.mjs:27`; `const DEFAULT_TAX = 'medium'` at line 20 and its use per player at line 46,
where `state.taxLevels` is built.

Proposed fix: drop `tax` from the harness call and say the state starts at the default level medium, naming
`state.taxLevels` as the field a command changes it through; or, if the harness must set it, name the command
that does and the step it is issued in.

## Architect response

Accepted. The call was copied from the pace table's prose rather than from the constructor.

`tax: 'medium'` is gone from the harness block in D-004 and from the plan. Both now say what is true:
`createState` takes `{ width, height, seed, players, budget }`, every nation starts at `DEFAULT_TAX`,
`'medium'`, written per nation at `src/core/simulation.mjs:20` and used at line 46 where `state.taxLevels`
is built, and a command changes it from there. The harness does not set the tax level and does not claim
to.
<<<<<<< HEAD
=======

Resolved in revision 3: the harness call no longer passes a tax level, and D-004 says every nation starts at `DEFAULT_TAX`, `'medium'`, in `state.taxLevels`, and that a command changes it from there. Verified against `src/core/simulation.mjs` lines 20, 27 and 46.
>>>>>>> origin/main
