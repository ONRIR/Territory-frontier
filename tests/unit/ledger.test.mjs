import test from 'node:test';
import assert from 'node:assert/strict';
import { createLedger } from '../../src/core/ledger.mjs';

test('credit and debit are exact integers', () => {
  const ledger = createLedger({ p1: 100, p2: 0 });
  assert.equal(ledger.balanceOf('p1'), 100);
  assert.equal(ledger.balanceOf('nobody'), 0);
  assert.deepEqual(ledger.credit('p2', 37), { ok: true, balance: 37 });
  assert.deepEqual(ledger.debit('p1', 40), { ok: true, balance: 60 });
  assert.equal(ledger.balanceOf('p1'), 60);
  assert.deepEqual(ledger.debit('p1', 60), { ok: true, balance: 0 });
  assert.ok(Number.isInteger(ledger.balanceOf('p1')));
  assert.deepEqual(ledger.entries(), [['p1', 0], ['p2', 37]]);
});

test('debit beyond the balance is refused and changes nothing', () => {
  const ledger = createLedger({ p1: 10 });
  const before = ledger.entries();
  const result = ledger.debit('p1', 11);
  assert.equal(result.ok, false);
  assert.match(result.reason, /cannot pay/);
  assert.deepEqual(ledger.entries(), before, 'a refused debit changed a balance');

  const negative = ledger.debit('p1', -5);
  assert.equal(negative.ok, false);
  const fractional = ledger.debit('p1', 1.5);
  assert.equal(fractional.ok, false);
  assert.deepEqual(ledger.entries(), before, 'a refused debit changed a balance');
});
