# O-1 - A4's refusal bound is not held by a test that can fail

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: code
Closed: answered at 287a73f8e8. The hook carries (scratch, rung, pass, tile); the A4 test asserts calls <= visits per rung and no tile visited twice in one pass. I re-ran the doubled-probe mutation myself: it now fails with "these candidates were visited twice in one pass", 10 pass 1 fail, and 11 pass 0 fail restored.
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
## Architect response

Accepted, and it took a second widening to make it true. The rung label alone was not enough, which I measured before claiming
otherwise: with `deps.observe(scratch, rung)` the doubled probe still passed, because the fixture saturates on the bill cap and
population before a second visit can place anything. Every count taken over the decision's outputs was identical: 320 expand
visits, 1 build, 238 recruit visits, 224 recruits, before and after the mutation. The reviewer's alternative, a used-up-tile
fixture, does not close it either: with one target tile holding one person the single loop makes 2 visits and the doubled loop
makes 4, and any bound loose enough for 2 is loose enough for 4.

Fix, as the operator widened it: `deps.observe(scratch, rung, pass, tile)`, same parameter, default no-op, return value never
read, code path identical. A4 now asserts no pass visits the same tile twice. The mutation
`for (const tile of [...targets, ...targets])` fails it: `not ok 10`, `recruit:0:9,11` visited twice in one pass, `pass 10 fail
1`, with the restored run green at 11/11 beside it in `evidence/t020c-mutations.out.txt`. The bound itself is unchanged: A4's
text is still accepted orders plus one per rung ending without accepting plus one per engine refusal, and the assertion is that a
rung never asks the engine more often than it visits a candidate.
