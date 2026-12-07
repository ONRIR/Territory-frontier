# O-2 - The A3 scan fails any file that uses the word, including T-012's caller

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: minor

Reason: D-003 keeps a second supply computation out by reading every file under `src/` and failing if any
file other than `supply.mjs` "contains a supply computation - a `supply` identifier, or a
distance-to-a-source walk". A3's criterion is that no other module computes a supply value of its own; a
scan for the identifier does not test that. It fails the moment a legitimate consumer exists: T-012
imports `supplyAt` and holds the result, and T-014 renders the number, and both will contain a supply
identifier without computing anything. The test would then be weakened under pressure or would block the
task it was written to protect.

Evidence: the plan's own test plan for A3 and D-003's "How the test keeps it true". The repository already
has the shape that trips it: `src/ui/snapshot.mjs` reads economy values and names them, and a UI that
shows supply will do the same. Nothing in the plan restricts the scan to a definition rather than a use,
and nothing says a file that imports `supplyAt` is allowed.

Proposed fix: make the scan test the property rather than the word - fail a file that defines a supply function or exports one (`export function supplyAt`, or any `export` whose name matches supply outside `supply.mjs`), and allow any file that imports `supplyAt` from `supply.mjs`; keep the distance-to-a-source walk scan but restrict it to files that do not import the entry point.

## Architect response
