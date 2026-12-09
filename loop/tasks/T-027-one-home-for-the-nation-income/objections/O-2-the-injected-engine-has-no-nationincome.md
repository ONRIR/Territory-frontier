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
