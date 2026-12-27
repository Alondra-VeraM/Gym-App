import test from 'node:test';
import assert from 'node:assert/strict';

test('backend environment defaults are defined', () => {
  const port = Number(process.env.PORT ?? 4000);
  assert.equal(Number.isNaN(port), false);
});
