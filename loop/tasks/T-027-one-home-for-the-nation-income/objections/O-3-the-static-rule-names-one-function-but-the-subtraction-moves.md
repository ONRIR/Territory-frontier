# O-3 - The static rule names one function, but the plan moves the subtraction into a second one

Status: CARRIED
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
