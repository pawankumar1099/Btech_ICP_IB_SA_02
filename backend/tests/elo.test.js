import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEloRatings } from '../utils/lib/elo.js';

describe('Elo rating calculation', () => {
  it('updates equal-rated players symmetrically when white wins', () => {
    const res = calculateEloRatings(400, 400, 'white', 32);
    assert.equal(res.whiteRatingBefore, 400);
    assert.equal(res.whiteRatingAfter, 416);
    assert.equal(res.blackRatingBefore, 400);
    assert.equal(res.blackRatingAfter, 384);
  });

  it('keeps ratings unchanged for equal players on draw', () => {
    const res = calculateEloRatings(800, 800, 'draw', 32);
    assert.equal(res.whiteRatingAfter, 800);
    assert.equal(res.blackRatingAfter, 800);
  });

  it('never drops below 100 Elo', () => {
    const res = calculateEloRatings(100, 1200, 'black', 32);
    assert.ok(res.whiteRatingAfter >= 100);
  });
});
