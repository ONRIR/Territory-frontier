# O-3 - The harness passes a tax level that `createState` does not accept

Status: OPEN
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
