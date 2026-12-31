import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('PlanCraft module src/api/client.ts exists and is non-empty', () => {
  const target = path.resolve('src/api/client.ts');
  assert.ok(fs.existsSync(target));
  const body = fs.readFileSync(target, 'utf8').trim();
  assert.ok(body.length > 0);
});
