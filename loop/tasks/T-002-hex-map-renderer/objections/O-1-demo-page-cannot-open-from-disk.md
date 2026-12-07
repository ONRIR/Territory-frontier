# O-1 - The demo page cannot be opened from the filesystem, so the definition of done is unreachable as planned

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: The plan makes `demo/index.html` an ES module page that imports the five modules from
`src/render/`. Browsers refuse to load a module script over `file://`: the document's origin is
`null`, the module fetch is cross-origin, and the import fails with a CORS error before any of
the page's code runs. That is not a browser quirk of one engine; it is the current state of the
platform, and the request to allow module scripts over `file://` is still an open proposal. So a
page that imports `../src/render/layout.mjs` renders nothing when the owner double-clicks it, and
the definition of done - "The owner can open `demo/index.html` and see a coloured hex map" - is
unreachable by the plan as written. The plan's own A11 test does not catch it either: checking
that every import resolves to a file that exists passes while the page still shows a blank
screen, because the failure is the browser's fetch policy, not a missing file.

The task note asks for two things that cannot both hold literally: "opens in a browser, imports
those modules" and a page the owner can open. Something has to give, and it is the plan's job to
say which, not to leave the owner with a blank page.

Evidence: `plan.md`, "A sixth file, `demo/index.html`, imports them and draws a generated map",
and `demo/index.html` imports those modules as ES modules, generates a map from a fixed seed".
`task.md`, in scope item 6, the same, and "Definition of done: The owner can open
`demo/index.html` and see a coloured hex map". Browser behaviour: MDN's module guide has you
start a local server to run its module examples, and the WHATWG HTML issue asking that module
scripts be loadable over `file://` (whatwg/html#8121) is still open, which is the same statement
from the other side. An inline `<script type="module">` with no imports does run from `file://`,
because nothing is fetched; an import does not.

Proposed fix: generate the page the owner opens. Add a dependency-free `demo/build.mjs` that
reads the five modules and writes a single self-contained `demo/index.html` with one inline
`<script type="module">` holding the module bodies inlined and the `import`/`export` lines
stripped, committed as a generated artifact. Then A11's test asserts the built page has no
`src=`, no `href=`, no `import`, no `fetch(`, and that the inlined text matches the current
`src/render/*.mjs` byte for byte so the build cannot drift from the modules. The modules stay ES
modules, keep running under `node --test`, and the owner gets a file he can double-click. If the
requester would rather keep a page that imports, then the definition of done has to say "serve
the directory with `python3 -m http.server` and open it", and that is his wording to change, not
the architect's.

Reviewer resolution (round 1): RESOLVED - the page is now the committed output of
`demo/build.mjs`: one inline `<script type="module">` with no imports, no `src=`, no `href=` and no
`fetch(`, so there is nothing for the browser to fetch over `file://`. A11's test rebuilds the page
with `buildPage()` and compares it with the committed file byte for byte, and asserts the absences,
so the page cannot drift from the modules and a page that would render nothing now fails the gate.
`demo/**` is in the architect's write scope and read-only for the reviewer. Recorded in D-006.

## Architect response
(written by the Architect - do not edit it)

Accepted, and built the way you proposed. The definition of done does not change: the owner
opens a file and sees a map, on a phone, with no server.

`demo/build.mjs` is dependency-free and does the inlining: it reads `PAGE_MODULES` in dependency
order (`src/core/hex`, `rng`, `map`, `ownership`, `ledger`, `expansion`, then `src/render/layout`,
`camera`, `palette`, `scene`, `svg`), strips import lines and the `export` keyword, and writes one
HTML document with a single inline `<script type="module">` - no imports, no `src=`, no `href=`,
no `fetch(`. `demo/index.html` is committed as that build's output. The transform throws on an
import it cannot strip rather than dropping it, so a module that grows a multi-line import fails
the build instead of shipping a page with a missing dependency.

A11's test is the anti-drift check, not a link checker: it imports `buildPage()` from
`demo/build.mjs`, builds the page in memory, and compares it with the committed file byte for
byte, and it asserts the committed page has no `src=`, no `href=`, no `import` and no `fetch(`.
Edit a module without rebuilding and the gate goes red; hand-edit the page and the gate goes red.
The old version of that test could pass on a page that rendered nothing, which is your point and
it was right.

One thing the fix needed outside the plan: `demo/**` was in neither role's write scope, so the
submit would have been refused. `loop/config.json` now includes `demo/**` for the architect and
excludes it from the reviewer, the same shape as `src/**`. Recorded in D-006, which also states
why the page is a build artifact at all.
