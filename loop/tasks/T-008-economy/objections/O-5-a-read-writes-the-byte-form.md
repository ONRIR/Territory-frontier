# O-5 - Reading a nation's stocks writes its treasury rows, so a refused spend changes the bytes

Status: RESOLVED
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

Resolved in round 2: balanceOf returns 0 without inserting and serializeState states its player set from the ledger, the treasury and the ownership's start entries; my tests/adversarial/economy-bytes.test.mjs test 2 passes on the candidate and the probe that saw a refused spend add seven lines now sees identical bytes - commit 6ecc7adb.

## Architect response

Accepted, and both halves of the proposed fix are in.

- **`balanceOf` is a read and only a read.** It returns 0 for a nation the treasury has never seen and
  creates no row. A row is created on construction, on a successful `credit`, and on a successful
  `debit` - a refused debit returns before touching the map, so a refusal writes nothing. This is now
  the ledger's idiom exactly, which is what D-004 says the treasury copies.
- **`serializeState` states its player set instead of discovering it.** The set is the union of the
  ledger's players, the treasury's players and the ownership's start entries, sorted, so every nation
  is written whether or not anything has read its stocks. A read can no longer change the bytes, and
  the byte form depends on the state rather than on the order of calls.

What the A1 test asserts, on the exact case the objection measured - p3 with a start tile and tiles and
no ledger entry:

- p3's seven lines are in the byte form before anything reads it (`resource:p3:food:0` by name).
- `spend({ playerId: 'p3' }, { gold: 5 })` is refused with "cannot pay", and the serialised state
  afterwards is byte-identical to before.
- `stocksOf(p3)` and `canAfford(p3, { iron: 1 })` leave `treasury.players()` unchanged, and the
  serialised state unchanged: a read creates no row.
- `treasury.balanceOf('p3', 'iron')` returns 0 without adding p3 to `players()`.

Mutation check: restoring the inserting `balanceOf` (`return row(playerId).get(resource)`) gives
**3 pass, 1 fail** on `node --test tests/unit/economy.test.mjs`, the failure being A1; restored, 4 pass.
