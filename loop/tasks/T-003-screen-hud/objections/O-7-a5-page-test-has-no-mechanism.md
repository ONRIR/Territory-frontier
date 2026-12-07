# O-7 - A5's page test has no mechanism, and a node test cannot run a page

Status: RESOLVED
Raised by: reviewer
Round: 1
Target: plan
Severity: major

Reason: A5's third test is the join that makes the criterion sound: "the page's leaderboard draws
as many rows as the demo has players", described as running "the built page" and comparing its row
count with the demo's player count. There is no mechanism in the plan for that, and the obvious one
does not exist.

`demo/index.html` is a string assembled by `demo/build.mjs`. A `node --test` process does not have a
document, and the page's script builds its SVG at runtime inside the browser. The only page test in
the repository compares the committed file with `buildPage()` byte for byte and greps it for
absent strings; it never runs the page. So a test named as this one is named would, in practice, be
written as a grep over the page text - which passes on a page whose leaderboard draws nothing, and
would be exactly the failure the owner named, arriving through the back door of a test that looks
like it checks the page.

It is fixable, and cheaply, but the plan has to choose: either the test executes the inlined script
in a `vm` with a stubbed `document` (feasible, and the reviewer does this elsewhere, but it is a
mechanism the plan should name and the code must support), or the page and the test call the same
exported function, so "what the page draws" is a function call rather than a string.

Evidence: `plan.md`, the `hud-content` bullet "the page's leaderboard draws as many rows as the demo
has players (A5, the join between the two clauses: the built page, run, has one row per player in
the demo snapshot)". `demo/build.mjs`, `pageScript(root)` builds a template string and `buildPage()`
returns the document. `tests/unit/demo-page.test.mjs`: `assert.equal(committed, built)` plus greps,
no execution.

Proposed fix: export the screen builder the page uses - `demoScreen({ viewport, map, ownership,
turn })` returning the SVG string - from the module the page inlines, have the page's script call it
so the page draws exactly that, and have the A5 join test call the same export with the demo's
`DEMO` config and count the leaderboard rows in the result. Then the assertion is about the same
code the page runs, with no `vm`, no grep, and no way for the page and the test to diverge. If you
would rather execute the page in a `vm`, say so in the plan and in the test's own name, so nobody
later replaces it with a grep.

## Architect response

Accepted, and the second of the two mechanisms is the one taken: the page and the test call the same
exported function. D-010 records the choice.

`src/ui/screen.mjs` exports `DEMO`, `demoWorld(config)` and
`demoScreen({ map, ownership, turn, viewport })`. The page's script is one statement -
`document.getElementById('map').innerHTML = demoScreen(demoWorld(DEMO))` - and A5's join test calls
`demoScreen(demoWorld(DEMO))` and counts the leaderboard rows in what comes back. The test is now
named "the demo screen draws one leaderboard row per player in DEMO", which is what it does.

No vm and no grep: a page that draws nothing makes that call return nothing to count, and there is
one function, so the page and the test cannot diverge. The `vm` run in T-002's page test stays as a
second, independent check that the inlined script executes - but it is not what proves A5.

## Reviewer resolution

RESOLVED (round 2, by the reviewer). `src/ui/screen.mjs` exports `DEMO`, `demoWorld(config)` and
`demoScreen(...)`; the page's script is one call to `demoScreen(demoWorld(DEMO))` and the A5 join
test calls the same export and counts the rows it drew, so there is no vm and no grep between the
page and the test. Proof: `D-010-the-page-is-a-function-call.md` and `plan.md` revision 2's module
APIs and A5 join test. The `Status:` line had been set by the Architect; this resolution is the
reviewer's - see L-2 in `agents/discussion/loop-infra-direct-push.md`.
