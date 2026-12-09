# Review R-1 - T-027-one-home-for-the-nation-income, plan round 1

Verdict: APPROVE

Approved with one minor objection carried into the implementation round. O-1 and O-2 are resolved and the revision is sound.
O-3 is a contradiction inside the plan between section 2's one shared subtraction and A1's static rule; it is one sentence
to settle and it blocks nothing that the round has to build, but it must not be settled silently, so it is CARRIED by this task's own build round and the
completion report has to say which helper A1 names. The loop's own rule settles the shape of this review: a minor finding is
noted in an approval, not carried as a rejection.

## What the revision changed, read against round 0 (`3ef1d84dac` to `e1c002edc2`)

- Section 0's table now separates the two numbers instead of calling one of them wrong: `nationIncome` is the home for the
  settlement's answer, and the refusal branch is "a second home, for a second and different number", with the number right
  and the arithmetic written twice.
- Section 1a is rewritten: rule 4 now quotes T-009's D-005 and says what a refusal does (tiles-only yield, gold upkeep not
  charged, food upkeep charged), rule 5 says the idling income is not the settlement's number and why that is right, and the
  paragraph that claimed the missing `buildings` argument was "an omission in a call, not a decision anyone recorded" is
  replaced with the measurement and with the two tests that assert D-005.
- Section 2 gives the arithmetic a home in an exported `idleIncome`, keeps `reason`, `short` and `upkeep` where they were, and
  states "the numbers do not move"; `ai.mjs` resolves `const incomeOf = deps.nationIncome ?? nationIncome;`.
- Section 4 replaces both false sentences: the refused step does move the ledger (`simulation.mjs:93-96`), and the report is
  not the only consumer.
- A5 pins a refusal golden taken before the change; A4 and A2 of `buildings.test.mjs` and `simulation.test.mjs` are named as
  D-005's own assertions that stay green untouched.

## O-1, closed after checking the substance rather than the prose

The number stays where D-005 put it, the arithmetic moves into one function, the test that replaces the old one asserts the
refused income equals that function's idling answer on a fixture where the two answers differ, and the two existing D-005
tests are left alone. I re-read the citations the revision leans on at this candidate and they hold: `nationIncome` at
`economy.mjs:190`, the refusal branch at `:379-392` with its inline copy at `:383`, `applyIncome` for an idle settlement at
`simulation.mjs:93-96`, `buildings.test.mjs` A4 at `:231-240`, `simulation.test.mjs` A2 at `:147-161`. The numbers it quotes
are the ones I measured, not new ones.

## O-2, closed after checking the fix reaches the caller

The resolved binding is the second route I proposed, it keeps a four-key injected engine working, and A2 gains the test that
proves it, in both directions: the fallback is used when `deps` omits the function, and a counted `nationIncome` in `deps` is
the one that runs. `tests/unit/ai-asks-the-engine.test.mjs:40-50` builds exactly that four-key engine and passes it at `:109`,
`:117` and `:125`, so the file stays untouched, which is what A6 needs.

## O-3, filed and carried, minor

Section 2 puts the subtraction in one shared place and A1 says the shape may appear only inside `nationIncome`. Both cannot
hold, and the two ways out are a failing test or a second home. The fix is to name the shared helper in section 2 and in A1,
and the implementation round is where it lands; the completion report must say which name A1 uses and show the test failing
on the inline form and passing on the shared one. If the round would rather resolve it by rewriting the plan sentence, that
is a plan edit and comes back here.

## Evidence

The gate on this branch, run rather than cited: `npm test`, 377 pass, 0 fail. Every line number above was read at this
candidate (`e1c002edc2`), not carried over from round 0. No acceptance box is ticked: there is still no code.

## What the approval is, and is not

It is approval of the plan as the round's contract, not a verdict on code that does not exist. O-1's fix is right, O-2's is
right, and section 1a now says in words the owner can check what a refusal is and is not, with D-005 quoted rather than
paraphrased.
