import test from 'node:test';
import assert from 'node:assert/strict';
import { getOrbitRadiusPreview } from '../core/player/targeting_preview.js';
import { ABILITY as TORNADO } from '../stats/heroes/claire/abilities/claire_danse_tornade.js';
import { ABILITY as WALL } from '../stats/heroes/trump/abilities/trump_build_the_wall.js';
import { ABILITY as TARIFF } from '../stats/heroes/trump/abilities/trump_tariff_line.js';
import { ARENA_1_PARAMS } from '../stats/maps/arena_1.js';

test('orbit radius preview follows the changing noisy point until the first click is committed', () => {
  const origin = { x: 100, y: 100 };
  const previewA = getOrbitRadiusPreview({ aimPoint: { x: 200, y: 100 }, origin, maxRadius: 154 });
  const previewB = getOrbitRadiusPreview({ aimPoint: { x: 212, y: 100 }, origin, maxRadius: 154 });
  assert.equal(previewA, 100);
  assert.equal(previewB, 112);
  assert.equal(getOrbitRadiusPreview({
    aimPoint: { x: 300, y: 100 }, origin, fixedRadius: 112, maxRadius: 154,
  }), 112);
});

test('targeted ability previews declare the generic aim marker and Claire tornado radius preview', () => {
  assert.equal(TORNADO.preview.kind, 'orbit-radius');
  assert.equal(WALL.preview.kind, 'two-point-segment');
  assert.equal(TARIFF.preview.kind, 'two-point-line');
  assert.ok(ARENA_1_PARAMS.aiming.aimPointIndicatorRadius > 0);
  assert.ok(ARENA_1_PARAMS.aiming.aimPointCrosshairRadius > 0);
});
