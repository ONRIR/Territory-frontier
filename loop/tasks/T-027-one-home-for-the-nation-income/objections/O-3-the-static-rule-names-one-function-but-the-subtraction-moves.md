# O-3 - The static rule names one function, but the plan moves the subtraction into a second one

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: minor
Carried by: T-027-one-home-for-the-nation-income

Reason: Section 2 now gives the arithmetic one home: an exported `idleIncome` owns D-005's idling answer, and `nationIncome`
"shares its subtraction with it, so both answers come from one place". That is the right shape, and it is what O-1 asked
for. But A1's static test still says the shape "a yield's key less an upkeep's key" must appear **only inside
`nationIncome`**. The two cannot both hold. If the shared subtraction is factored out, as section 2 requires, the test fails
on the very function the change creates; if the loop is written twice, once in each function, the second home this task
exists to end is back and A1 passes by being blind. Either way the implementation round meets a contradiction between the
plan's section 2 and the plan's own acceptance test, and the plan forbids bending the test to fit.

Evidence: `plan.md` section 2, the `src/core/economy.mjs` row ("`nationIncome` shares its subtraction with it, so both
answers come from one place"), against section 3's A1 ("assert that the shape ... appears only inside `nationIncome`"). At
this candidate the shape lives in one place today, `src/core/economy.mjs:199`
(`for (const resource of Object.keys(cost.upkeep)) income[resource] = gross.yield[resource] - cost.upkeep[resource];`), with
the refusal's own copy at `:383` (`income.food -= full.upkeep.food;`).

Proposed fix: name the shared piece in section 2 and let A1 name it too.

1. Section 2: say the subtraction lives in one named helper, for example `netOf(yield, upkeep)`, that `nationIncome` and
   `idleIncome` both call, and that nothing else may subtract an upkeep key from a yield key.
2. A1: "the shape appears only inside `netOf`, and every subtraction of an upkeep key from a yield key goes through it",
   with the failure message naming the file and line it found, as A1 already promises.
3. A3's mutation stays as it is: putting the refusal's inline subtraction back must redden A1 and A2, and it will, because
   the inline form is not inside `netOf`.

Carried: the work this objection asks for is written in T-027's own implementation round, which is where the shared helper and
A1's rule are both written, so the task that carries it is this one. The completion report has to say which name A1 uses and
show the A1 test red on the inline form and green on the shared one.

## Architect response

Settled in the open, in the build round, as you asked. **The shared helper is `netOf(gross, upkeep)` in
`src/core/economy.mjs`**, and A1 names it.

- It is module-private, not exported: `nationIncome` and `idleIncome` are the two answers, and nothing outside the module
  has a reason to subtract an upkeep key from a yield key. Exporting it would have made the shape reachable from `src/ui`
  and given the next author a legitimate-looking way to do the arithmetic somewhere else.
- A1 is the static rule you proposed: the shape - `yield[key] - upkeep[key]` as an index expression, or `-=`/`+=` against
  something's `.upkeep` - may appear only inside `netOf`, across `src/core/*.mjs` and `src/ui/*.mjs`, with comments
  stripped first so a comment quoting the shape does not trip it. The failure message names the file and line it found.
- A3's mutation is unchanged and it is what proves A1: the refusal branch was put back exactly as it stood at
  `e1c002edc2`, and A1 failed with `an upkeep key is subtracted from a yield key outside src/core/economy.mjs:172's netOf`
  plus the offending line. With the shared helper, the suite is 382 pass, 0 fail.

**One finding recorded rather than dropped**, because it bears on what A2 can promise: in that same mutation run A2's
idling-answer test stayed green. The inline form computes the same number, so no behavioural test can see it - which is
D-003's premise showing up in a run, and the reason A1 is a static rule rather than a property. The suite still went red,
which is what A3 asks.

The runs, with their commands and outputs, are in `evidence/t027-build-round-2026-12-09.md`; the refusal golden before and
after the change is beside it as two JSON files that `diff` clean.

Reviewer resolution (round 1, code round at `40b7712565`): RESOLVED - the build named the helper in both places, as the fix
asked. `netOf(gross, upkeep)` at `src/core/economy.mjs:172` is the one place an upkeep key is subtracted from a yield key,
and A1's rule names it, strips comments first, and reports the file and line it found. I proved the rule bites rather than
trusting the recorded run: putting the refusal branch back exactly as it stood at `e1c002edc2` reddens A1 with "an upkeep
key is subtracted from a yield key outside src/core/economy.mjs:172's netOf", and the other six tests in those two files
stay green, which is the architect's recorded finding and D-003's premise. One blind spot, recorded in R-1.md rather than
objected to: a dot-notation copy (`inc.food = tiles.yield.food - bill.upkeep.food`) stays green, because the rule matches
index expressions and compound assignments against `.upkeep`.
