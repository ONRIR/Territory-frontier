# D-002 - The four commands, their shapes, and the validator

**Decision.** `src/core/commands.mjs` defines the command list and nothing else. A command is a plain
object with a `type`, a `playerId` and its arguments:

| Type | Shape | Rule it calls |
|---|---|---|
| `expand` | `{ type: 'expand', playerId, tile: { q, r } }` | `expansion.expand` |
| `build` | `{ type: 'build', playerId, tile: { q, r }, building, level }` | `buildings.build` |
| `upgrade` | `{ type: 'upgrade', playerId, tile: { q, r } }` | `buildings.upgrade` |
| `end-step` | `{ type: 'end-step', playerId }` | `economy.stepEconomy` then `applyIncome` |

`validateCommand(command, { players })` checks the shape before anything is applied: the type is one of
the four, the player is a string the match knows, the tile has integer `q` and `r`, `building` is one of
T-009's twelve, `level` is an integer from 1 to 5, and no unknown key is present. It answers
`{ ok: true }` or `{ ok: false, reason }` and never touches the state.

**Why the shape check is separate from the rule.** A rule refusal ("you cannot afford this tile") and a
malformed command ("this is not a command") are different failures and the log must be able to tell
them apart: a malformed command is a bug in whatever produced the log, while a rule refusal is the game
answering. The step records both with a reason, and the validator's reasons all start `malformed:` so
the two are distinguishable in a log.

**Why `recruit` and `move` are not in the list.** The task's own rule: a command type is in the list
only when its rule exists. Both arrive with T-012, and their shapes are T-012's to fix, not this task's
to guess.

**Why `end-step` carries a player.** Settlement is per nation (D-003), so the command says whose economy
settles. It has no other arguments: everything it needs is in the state.

## What the code does (code round)

`validateCommand(command, { players })` is the only gate, and it refuses every key it did not expect: a
command whose key set is not exactly the one its type names is `malformed`, so a typo in a log's field name
fails loudly instead of being ignored. `players` is optional; when a caller has the match's nation list, a
command for a nation the match does not know is malformed rather than refused.

The canonical lines are:

```
expand p1 3,4
build p1 3,4 warehouse 1
upgrade p1 3,4
end-step p1
```

`commandLine` validates before it writes, so a broken command can never reach a log; `parseCommandLine`
validates what it read, so a broken line throws instead of producing a command that would be refused later
with the wrong reason. Both directions round-trip for all four types, including negative coordinates.

## Revision 2 - the parser counts tokens (R-1 note 2)

`parseCommandLine` dropped trailing tokens: `expand p1 3,4,5` parsed and validated, with the extra token
ignored, while the module's own comment says a log is data and not a guess. Each type now has a token
count - `expand` 3, `upgrade` 3, `build` 5, `end-step` 2 - and a line with any other count is refused as
`malformed:` with the count it got. The canonical lines were already right; the parser is now as strict as
its doc, and a log with a stray field fails where it was written rather than where it was replayed.
