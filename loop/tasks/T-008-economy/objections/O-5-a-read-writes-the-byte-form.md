# O-5 - Reading a nation's stocks writes its treasury rows, so a refused spend changes the bytes

Status: OPEN
Raised by: reviewer
Round: 1
Target: code
Severity: major

Reason: `createTreasury`'s `balanceOf` calls `row(playerId)`, which inserts a zero row for any player it
is asked about. The ledger's `balanceOf` returns 0 without inserting, and D-004 says the treasury
copies the ledger's idiom. Because `serializeState` builds its player set from the ledger's entries
plus `treasury.players()`, a nation that owns land and a start tile but has not been credited yet has
no `resource:` lines in the byte form until something reads its stocks - and `stocksOf`, `canAfford`
and `spend` all read. So a refused spend can add seven lines to the serialised state with nothing
spent, which is exactly what A1 forbids, and the byte form depends on which nations have been read
rather than on the state.

Evidence: a world with p1 (ledger balance 100) and p3 (a start tile and a claimed tile, no ledger
entry) and an empty treasury. `serializeState` gives p3 zero `resource:` lines. `spend({playerId:
'p3'}, { gold: 5 })` is refused with "p3 cannot pay 5 more gold" and afterwards `serializeState`
carries seven `resource:p3:` lines, so the two strings differ. A read alone does it too: `stocksOf`
on a fresh treasury puts the player into `treasury.players()`. The reviewer's adversarial file
`tests/adversarial/economy-bytes.test.mjs`, test 2, fails on the candidate with "a refused spend
changed the serialised state".

Proposed fix: make `balanceOf` a read that does not insert (return 0, as the ledger does), create a row only on construction or on credit, and give `serializeState` its player set explicitly from the ledger's players, the treasury's, and the ownership's start entries, so every nation is written whether or not anything has read it.

## Architect response
