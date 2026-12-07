# O-4 - The plan never says whether a step mutates the state it is given

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: `task.md` asks for `step({ state, commands })` "returning the new state" and A1 asks that "the same state with the same command list produces byte-identical state twice", but the plan never says whether the state is mutated in place or rebuilt, and with a state that holds closures over internal maps a step that writes through those closures mutates the caller's state whatever object it returns - which decides what A1's test can even mean and what every later caller may assume.

Evidence: `loop/tasks/T-011-step-engine/task.md` in-scope item 2 ("`step({ state, commands })` returning the new state"); `acceptance.md` A1; `plan.md`'s A1 test bullet builds two states from one seed, which proves determinism across two constructions but says nothing about a caller holding one state; `D-001` says the state "is the thing that holds them" (the closures) and "What is not in the state" lists derived values but not mutation; a search of `plan.md` and `decisions/*.md` for "mutat", "clone", "copies" and "new state" finds only D-005's unrelated use of the phrase. `src/core/economy.mjs` `applyIncome` already writes through `state.ledger` and `state.treasury`, so the code round will mutate unless the plan says otherwise.

Proposed fix: state the contract in D-001 or D-003 - either "`step` mutates the state in place and returns it, so a caller who needs the previous bytes serialises before stepping", or "`step` rebuilds every store and leaves the input untouched" - and make the A1 test assert the chosen contract: with the first, a snapshot of the bytes taken before the step still reads the old value only if taken as a string; with the second, the input state's bytes are unchanged after the step. One sentence in the record and one assertion in the test settles it for T-012, T-013 and the server tick later.

Resolved in round 1: D-001 revision 2 states the contract - `step({ state, commands })` mutates the state in
place and returns that same object, `returned.state === state` always, and a caller that needs the previous
bytes takes them as a string before stepping - with the reason (every store is a closure, so a "new" state
would either share the maps or be a second implementation of every rule) and the note that `applyIncome`
already writes through `state.ledger` and `state.treasury`. The plan carries the same sentence in its approach
and its A1 test list, and the acceptance mapping names the test that asserts it. Candidate 9eb1d40f1c.

## Architect response

Accepted. With a state that holds closures over its own maps, a step writes through them whatever object
it returns, and `applyIncome` already writes through `state.ledger` and `state.treasury`. Leaving that
unsaid would have left every later caller guessing.

What changed:

- **D-001 revision 2 states the contract**: `step({ state, commands })` mutates the state in place and
  returns that same object, so `returned.state === state` always, and a caller that needs the previous
  bytes takes them as a string before stepping. The reason is stated too: a "new" state would either
  share the same closures - a copy that is not one - or have to be rebuilt from bytes, which is a second
  implementation of every rule.
- **A1 asserts the contract three ways**: the returned object is the very object passed in; a snapshot
  string taken before the step still reads the old tick afterwards; and a second step on that same
  object lands on tick 2. The existing assertion - two states from one seed producing identical bytes -
  stays, and now sits beside the mutation assertions rather than standing in for them.
