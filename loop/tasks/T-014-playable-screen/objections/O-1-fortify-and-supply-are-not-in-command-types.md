# O-1 - FORTIFY and SUPPLY are not in COMMAND_TYPES, so D-004 promises commands that do not exist

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-004 section 2 and the plan's churn section both say "FORTIFY and SUPPLY issue the commands they
draw. Both are in `COMMAND_TYPES` already and both draw today with nothing behind them; after this task they
hold ground and raise a resolvable force." The command set has six types and neither of those two is among
them. So the plan's answer to D-009's churn rests on two controls that cannot issue anything, and D-001's own
test - every control's command is one `validateCommand` accepts for the state - would fail on them.

Evidence: `src/core/commands.mjs:12` is `COMMAND_TYPES = Object.freeze(['expand', 'build', 'upgrade',
'end-step', 'recruit', 'move'])`; `KEYS` at :14 and `COMMAND_TOKENS` at :24 list the same six and nothing else.
The plan's own approach section 3 names exactly three commands for this task (build, expand, end-step), which
contradicts D-004's two more.

Proposed fix: correct D-004 section 2 and the plan's churn paragraph to what the code allows - the two
controls stay inert and out of scope, and the churn answer rests on the power panel, the draw ending and the
surrender. If the owner wants fortify and supply to act, that is two new command types in T-011's set with
their own decision, refusals and tests, and it needs his word; it cannot ride inside a task that says no rule
changes here.
