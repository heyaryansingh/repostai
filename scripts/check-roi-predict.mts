/**
 * Self-check: predictROI with a zero planned cost returns 0 ROI, not NaN.
 * Run with: node --experimental-strip-types scripts/check-roi-predict.mts
 */
import assert from 'node:assert';
import { ContentROICalculator } from '../src/lib/content-roi-calculator.ts';

const perf = { impressions: 1, reach: 1, engagement: 1, clicks: 1, conversions: 1, revenue: 200 };
const hist = [{ id: 'a', title: 't', platform: 'x', publishDate: new Date(), perf, performance: perf,
  cost: { creationTime: 1, hourlyRate: 50, toolsCost: 0, promotionCost: 0 } }];
const r = new ContentROICalculator().predictROI(hist as any, { creationTime: 0, hourlyRate: 50, toolsCost: 0, promotionCost: 0 });
assert.equal(r.estimatedROI, 0);
assert.ok(Number.isFinite(r.confidenceInterval.low));
console.log('ok');
