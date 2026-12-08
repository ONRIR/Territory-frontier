# O-1 - A4's refusal bound is not held by a test that can fail

Status: OPEN
Raised by: reviewer
Round: 0
Target: code
Severity: major

Reason: A4 now carries "plus one per engine refusal inside a rung", with the requirement that the refusals inside one recruit rung
be shown never to exceed the candidate tiles that rung considered, and that the rung be shown to terminate. The test meant to hold
that makes two assertions: `counts.canAfford <= boundaries.length`, which restates the code's own order because every
`affordable()` call is preceded by an `observe()` call, and `recruits <= 64 * ownedTiles`, which bounds the recruits accepted
rather than the refusals made. I doubled the recruit rung's probe - `for (const tile of [...targets, ...targets])` - and all 11
tests stayed green.

Proposed fix: give `deps.observe` the rung as a second argument (default a no-op, like the rest of the object) and assert, in the
recruit rung, that the `canAfford` calls never exceed the candidate boundaries that rung visited, with the decision returning. The
doubled-probe mutation then fails. The alternative is a used-up-tile fixture and the same assertion recorded through the wrapper,
if widening the hook is not wanted.
