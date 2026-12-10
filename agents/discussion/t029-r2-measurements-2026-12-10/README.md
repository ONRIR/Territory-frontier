# T-029 build round 2 - the reviewer's measurements

Device and date: the reviewer worktree, `.worktrees/reviewer`, synced to the candidate `99c689781a`, node 22.23.5, on
2026-12-10 (Africa/Cairo). Every number in `../../reviews/R-2.md` comes from one of these scripts, run from
`.worktrees/reviewer`, and the output quoted beside it is what the run printed.

## `a6.mjs` - the A6 comparison, both runs

    node agents/discussion/t029-r2-measurements-2026-12-10/a6.mjs

    with the muster    {"steps":40,"men":870,"net":{"p1":214,"p2":-68},"perStep":{"p1":5.35,"p2":-1.7},"perSecond":{"p1":0.1783,"p2":-0.0567},"lowest":{"p1":30,"p2":7},"seed":7}
    without the muster {"steps":40,"men":507,"net":{"p1":1402,"p2":745},"perStep":{"p1":35.05,"p2":18.625},"perSecond":{"p1":1.1683,"p2":0.6208},"lowest":{"p1":130,"p2":99},"seed":7}

Deterministic: two runs of the same script printed the same figures, and `runMatch({ seed: 7, steps: 40, muster })` from
`src/core/match.mjs` agrees to the gold. The round's evidence page states +217 / -58 and +1405 / +755 for the same four
cells; that table is the pre-`99c689781a` measurement (O-5).

## `repro.mjs` - O-6, the raised count above the cap, with no AI involved

    node agents/discussion/t029-r2-measurements-2026-12-10/repro.mjs

    after 10 ticks  men(0,0)= 1 raised= 1 stored= 1 counter= 0
    moved the raised man off: {"ok":true,"joined":true,"from":"0,0","to":"1,0","unit":"infantry","count":1}
    after the move  men(0,0)= 0 raised= 0 stored= 1
    after 10 more   men(0,0)= 1 raised= 1 stored= 2 cap=1
    stored per tile: {"0,0":2,"0,1":1,"1,0":1} men standing: 0,1:1 1,0:2 0,0:1

Three owned tiles, the centre at `0,0`, `GARRISON_CAP_PER_TILE = 1`: a replacement raised after the first man leaves
leaves the stored count at 2 on a tile holding one man.

## `impact.mjs` - how far the drift reaches in the seed-7 match

    node agents/discussion/t029-r2-measurements-2026-12-10/impact.mjs

    {"menAtStep40":870,"tilesAboveCap":151,"worst":2,"tilesStoredAboveMen":2187,"steps":40}

With `noteRaised` taking the pre-placement count from `roomFor` (the fix proposed in O-6), the same script on that patch
printed `{"menAtStep40":870,"tilesAboveCap":0,"worst":0,"tilesStoredAboveMen":1127,"steps":40}` - the over-cap readings go
and the men do not move.

## The mutations, and how each was run

Each was applied to one file in a copy of `src/` and `tests/`, the named test files run with `node --test`, and the copy
thrown away; nothing was mutated in the worktree. The pattern replaced is quoted in `../../reviews/R-2.md`.
