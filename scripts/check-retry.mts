/**
 * Self-check: undefined options must fall back to defaults.
 * Run with: node --experimental-strip-types scripts/check-retry.mts
 */
import assert from 'node:assert';
import { retryWithBackoff } from '../src/lib/retry-utility.ts';

let calls = 0;
const r = await retryWithBackoff(async () => { calls++; return 'ok'; }, { maxRetries: undefined, baseDelay: undefined });
assert.equal(r, 'ok');
assert.equal(calls, 1);
console.log('ok');
