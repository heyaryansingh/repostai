/**
 * Self-check: emotion words match whole words (not substrings), confidence
 * counts sentiment words rather than their signed sum, blank text is neutral.
 * Run with: node --experimental-strip-types scripts/check-sentiment.mts
 */
import assert from 'node:assert';
import { analyzeSentiment, detectEmotions } from '../src/lib/sentiment-analyzer.ts';

const mission = detectEmotions('Our mission is to ship gloves');
assert.equal(mission.sadness, 0); // "mission" is not "miss"
assert.equal(mission.joy, 0); // "gloves" is not "love"
assert.equal(mission.neutral, 1);
assert.ok(detectEmotions('We missed you and loved it').sadness > 0);

const mixed = analyzeSentiment('not great but awesome');
assert.ok(mixed.confidence > 0, 'negated + plain positive must not cancel confidence');

assert.deepEqual(analyzeSentiment('   great   '), analyzeSentiment('great'));
assert.equal(detectEmotions('').neutral, 1);
console.log('ok');
