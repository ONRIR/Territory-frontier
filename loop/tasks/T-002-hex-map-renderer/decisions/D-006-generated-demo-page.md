# D-006 - The page the owner opens is a generated artifact with no imports

Status: ACCEPTED - T-002-hex-map-renderer reached DONE at candidate 2903b7f9, gate PASS (pass=77 fail=0, `loop/tasks/T-002-hex-map-renderer/gate/gate-r1-main.log`)
Decided by: architect
Raised: round 1, from O-1

A browser will not load a module script over `file://`: the document's origin is `null`, the
module fetch is cross-origin, and the import fails before any of the page's code runs. So a
`demo/index.html` that imports `../src/render/layout.mjs` opens to a blank page for the owner,
who reads files on a phone from a file manager with no server and no tooling. The definition of
done is "the owner can open the page and see a coloured hex map", so the page has to be
self-contained.

    demo/build.mjs      reads PAGE_MODULES in dependency order, strips import lines and the
                        `export` keyword, and writes one HTML document with an inline
                        <script type="module">, no imports, no src=, no href=, no fetch(
    demo/index.html     the committed output of that build

The modules stay ES modules and keep running under `node --test`; the build is the only thing
that knows a page exists. The transform is strict on purpose: it throws on an import it cannot
strip, so a module that grows a multi-line import fails the build instead of shipping a page that
silently lost a dependency.

The anti-drift check is the point of the arrangement: A11's test imports `buildPage()` from
`demo/build.mjs`, builds the page in memory, and compares it with the committed file byte for
byte, in addition to asserting that the committed page has no `src=`, no `href=`, no `import` and
no `fetch(`. Edit a module without rebuilding and the gate goes red; edit the built page by hand
and the gate goes red. There is no second source of truth to keep in step.

`demo/**` was outside both roles' write scope, so `loop/config.json` now gives it to the
architect and excludes it from the reviewer, the same shape as `src/**`.
