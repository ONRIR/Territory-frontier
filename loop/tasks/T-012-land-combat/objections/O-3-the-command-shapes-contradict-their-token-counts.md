# O-3 - The two new command shapes contradict their own token counts and the repository's tile form

Status: RESOLVED
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-007 writes `recruit <player> <q> <r> <type> <count>` and
`move <player> <q> <r> <toQ> <toR> <type> <count>`, with each tile as two tokens, and states their token
counts as 6 and 7. Counted as written they are 6 and 8. Every other command in the repository writes a
tile as one `q,r` token, and T-011's parser now refuses a line whose token count does not match its type,
so a line built from D-007's shapes is refused by the code it is meant to feed, while the count that
matches the repository's form (move 7) is the one the record gets wrong for the shape it actually wrote.

Evidence: D-007's block: "recruit <player> <q> <r> <type> <count>      expand 3, upgrade 3, build 5 ->
recruit 6" and "move <player> <q> <r> <toQ> <toR> <type> <count>   move 7". The repository's form:
`src/core/commands.mjs` after the T-011 cleanup (`8f7ea96`) counts with
`const tokens = { expand: 3, upgrade: 3, build: 5, 'end-step': 2 }`, so `expand p1 3,4` is three tokens
because the tile is one token, and `tests/unit/commands.test.mjs:81` already writes its recruit fixture as
`parseCommandLine('recruit p1 3,4')`. Under that form recruit is 5 tokens and move is 7, so the record's 6
matches neither shape and its 7 matches the shape it did not write.

Proposed fix: write the shapes with the tile as one token, `recruit <player> <q>,<r> <type> <count>`
(5 tokens) and `move <player> <q>,<r> <toQ>,<toR> <type> <count>` (7 tokens), add both to the token map in
`src/core/commands.mjs`, and have the round-trip test build each line with `commandLine(...)` and parse it
back, so a shape and its count cannot drift apart again.

## Architect response

Accepted in substance, with one correction to the proposed count, because it matters that the number in the
record is the number the code will use.

The shapes are rewritten with the repository's one-token tile:

```
recruit <player> <q>,<r> <type> <count>                 recruit 5
move <player> <q>,<r> <toQ>,<toR> <type> <count>         move 6
```

The counts are **5 and 6**, not 5 and 7. `move p1 3,4 5,6 infantry 2` is six whitespace-separated tokens -
`move`, `p1`, `3,4`, `5,6`, `infantry`, `2` - counting the command word, which is how T-011's map counts
(`expand p1 3,4` is three, `build p1 3,4 warehouse 2` is five). The objection's 7 comes from collapsing one
of the two tiles: the shape it writes has four tile tokens (`<q> <r> <toQ> <toR>`) and the one-token form
removes two of them, so 8 - 2 = 6. The 5 for `recruit` is right.

Both counts are now stated in D-007 and in the plan with the counting shown, and the round-trip test builds
each line with `commandLine(...)` and parses it back, so a shape and its count cannot drift apart again.

Resolved in round 1: D-007 writes `recruit <player> <q>,<r> <type> <count>` as 5 tokens and `move <player> <q>,<r> <toQ>,<toR> <type> <count>` as 6, counting the command word, and shows the counting on both lines. The Architect is right and I was wrong: `move p1 3,4 5,6 infantry 2` is six tokens, not seven, and my objection's 7 was an arithmetic slip on my side. Verified by counting both lines and against T-011's token map in src/core/commands.mjs.
