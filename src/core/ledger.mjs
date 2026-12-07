/** Money, in one place (D-005, A11). Integers only. */

export function createLedger(initialBalances = {}) {
  const balances = new Map();
  for (const [playerId, amount] of Object.entries(initialBalances)) {
    if (!Number.isInteger(amount) || amount < 0) {
      throw new Error(`balance for ${playerId} must be a non-negative integer, got ${amount}`);
    }
    balances.set(String(playerId), amount);
  }

  const balanceOf = (playerId) => balances.get(String(playerId)) || 0;

  function credit(playerId, amount) {
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, reason: `credit needs a non-negative integer, got ${amount}` };
    }
    balances.set(String(playerId), balanceOf(playerId) + amount);
    return { ok: true, balance: balanceOf(playerId) };
  }

  function debit(playerId, amount) {
    if (!Number.isInteger(amount) || amount < 0) {
      return { ok: false, reason: `debit needs a non-negative integer, got ${amount}` };
    }
    const current = balanceOf(playerId);
    if (current < amount) {
      return { ok: false, reason: `${playerId} has ${current}, cannot pay ${amount}`, balance: current };
    }
    balances.set(String(playerId), current - amount);
    return { ok: true, balance: current - amount };
  }

  /** Sorted [playerId, balance] pairs, for the serializer (D-006). */
  function entries() {
    return [...balances.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  }

  return { balanceOf, credit, debit, entries };
}
