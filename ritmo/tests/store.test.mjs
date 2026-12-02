import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDay } from '../public/store.js';

test('uses local calendar components at the UTC day boundary', () => {
  const previousZone = process.env.TZ;
  try {
    process.env.TZ = 'America/Sao_Paulo';
    assert.equal(localDay(new Date('2026-12-01T02:59:59Z')), '2026-11-30');
    assert.equal(localDay(new Date('2026-12-01T03:00:00Z')), '2026-12-01');
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});

test('rejects dates that cannot be represented with a four-digit year', () => {
  assert.throws(() => localDay(new Date(NaN)), RangeError);
  assert.throws(() => localDay(new Date(10000, 0, 1)), RangeError);
});
