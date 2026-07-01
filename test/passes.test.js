import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';

import { buildPass, qrPayload, isExpired, PASS_TYPES } from '../src/passes.js';
import { PassStore } from '../src/store.js';

test('buildPass creates a normalised pass', () => {
  const pass = buildPass({
    type: 'event',
    title: '  Concert  ',
    holderName: 'Alex',
    fields: { Seat: '12A', Empty: '' },
  });
  assert.equal(pass.title, 'Concert');
  assert.equal(pass.type, 'event');
  assert.ok(pass.id);
  assert.deepEqual(pass.fields, { Seat: '12A' });
  assert.equal(pass.expiresAt, null);
});

test('buildPass rejects invalid input', () => {
  assert.throws(() => buildPass({ type: 'nope', title: '', holderName: '' }), {
    statusCode: 400,
  });
});

test('buildPass parses expiry to ISO', () => {
  const pass = buildPass({
    type: 'boarding',
    title: 'Flight',
    holderName: 'Sam',
    expiresAt: '2030-01-01T10:00',
  });
  assert.equal(new Date(pass.expiresAt).getUTCFullYear(), 2030);
});

test('isExpired reflects expiry', () => {
  const past = buildPass({
    type: 'coupon',
    title: 'Deal',
    holderName: 'Sam',
    expiresAt: '2000-01-01T00:00:00Z',
  });
  assert.equal(isExpired(past), true);
  const future = buildPass({ type: 'coupon', title: 'Deal', holderName: 'Sam' });
  assert.equal(isExpired(future), false);
});

test('qrPayload encodes identity', () => {
  const pass = buildPass({ type: 'loyalty', title: 'Card', holderName: 'Sam' });
  const payload = JSON.parse(qrPayload(pass));
  assert.equal(payload.id, pass.id);
  assert.equal(payload.type, 'loyalty');
});

test('PASS_TYPES has expected categories', () => {
  assert.ok(PASS_TYPES.event && PASS_TYPES.boarding && PASS_TYPES.membership);
});

test('PassStore add/list/get/remove round-trip', async () => {
  const file = join(tmpdir(), `passes-test-${process.pid}-${Date.now()}.json`);
  const store = new PassStore(file);
  try {
    const pass = buildPass({ type: 'event', title: 'A', holderName: 'B' });
    await store.add(pass);
    assert.equal((await store.list()).length, 1);
    assert.equal((await store.get(pass.id)).title, 'A');
    assert.equal(await store.remove(pass.id), true);
    assert.equal(await store.remove(pass.id), false);
    assert.equal((await store.list()).length, 0);
  } finally {
    await rm(file, { force: true });
  }
});
