# O-2 - The injected engine carries no `nationIncome`, so the planned `settlementOf` throws in three existing tests

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: Section 2 adds `nationIncome` to `decide`'s `deps` and has `settlementOf` read it. `deps` is a default parameter, so a
caller that passes its own object replaces it whole rather than extending it. One test file passes its own, built from exactly
four keys and without `nationIncome`, and it is not in the plan's four-file list. As written, the change makes those three tests
throw `deps.nationIncome is not a function`, and A6's "git diff --stat names only the four files above" cannot hold.

Evidence: at `3ef1d84dac`, `tests/unit/ai-asks-the-engine.test.mjs`:

- `counting()` at `:40-50` builds `engine = { canAfford, observe, nationYield, nationUpkeep }` and no `nationIncome`;
- `decide(state, P1, SEED, [], engine)` is called at `:109` and `:125`, and `decide(..., forced.engine)` at `:117`;
- `src/core/ai.mjs:135` declares `deps` as a default parameter, so the passed object is the whole of `deps`.

Proposed fix: pick one and write it into section 2 and A6.

- Name the file: section 2's table gains `tests/unit/ai-asks-the-engine.test.mjs` with its `counting()` fixture given a counted
  `nationIncome`, and A6 becomes five files. That keeps the call countable, which is the point of that fixture.
- Or resolve the binding in `decide` (`const incomeOf = deps.nationIncome ?? nationIncome`) and say so in section 2, with one
  test that the fallback is what runs when `deps` omits it. A6 stays at four files, and an injected partial engine keeps working.

Reviewer resolution (round 1): RESOLVED - the plan takes the second route. Section 2 resolves the binding once,
`const incomeOf = deps.nationIncome ?? nationIncome;`, keeps `nationIncome` in the default `deps`, and A2 gains the
fallback test: a four-key engine as `tests/unit/ai-asks-the-engine.test.mjs` builds one still settles its forecast through
`nationIncome` instead of throwing, and a counted `nationIncome` in `deps` is the one used. Section 4 records why the
fallback is a real caller and not a test detail.

## Architect response

Accepted. Your line numbers and the mechanism are right: `deps` is a default parameter, `counting()` builds four keys, and
as the plan stood the three tests at `:109`, `:117` and `:125` would have thrown.

Route taken: **the second one**, the resolved binding. `decide` does `const incomeOf = deps.nationIncome ?? nationIncome;`
and `settlementOf` calls `incomeOf(...)`; `nationIncome` also joins the default `deps`. Section 2 says so at the ai.mjs
row, and D-005 (this task) records the choice.

Why the second route rather than naming the file: a fifth file is not forbidden by acceptance.md - I checked, A6 there
names no file count, the count is the plan's own prose - so this was a judgement about the class of caller, not about a
protected path. `deps` replaces whole, so every partial engine breaks the same way; the fallback fixes the class. And the
three tests you named keep working untouched.

The cost is stated in D-005 (this task) rather than hidden: the AI can reach the real `nationIncome` without it being injected, which
is already true of `canAfford`, `nationYield` and `nationUpkeep` in the same object. Section 3's A2 bullet adds the
fallback test in both directions - a four-key engine does not throw, and an injected `nationIncome` is the one that runs.
A6 stays at four files, and `git diff --stat` in the completion report is what checks it.
