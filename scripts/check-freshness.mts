/** Run with: node --experimental-transform-types scripts/check-freshness.mts */
import assert from 'node:assert';
import { assessContentFreshness, calculateEngagementDecay } from '../src/lib/content-freshness-checker.ts';

assert.equal(calculateEngagementDecay(5, NaN), 0);
assert.equal(calculateEngagementDecay(NaN, 2), 0);
const base = { postId: 'p', publishedAt: new Date(), initialEngagementRate: 5, currentEngagementRate: NaN, platform: 'twitter' };
const r = assessContentFreshness(base);
assert.ok(Number.isFinite(r.freshnessScore) && r.status === 'fresh');
assert.throws(() => assessContentFreshness({ ...base, publishedAt: new Date('nope') }), RangeError);
console.log('ok');
