import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, fromHex, hslToRgb, pickSeeds, rgbToHsl, toHex } from '../src/shared/color.ts';

test('hex and HSL round-trip', () => {
  for (const hex of ['#0a84ff', '#ff453a', '#1e1e1e', '#ffffff', '#000000', '#9db4ff']) {
    assert.equal(toHex(hslToRgb(rgbToHsl(fromHex(hex)))), hex);
  }
});

test('contrast of black on white is 21', () => {
  assert.equal(Math.round(contrast([0, 0, 0], [255, 255, 255])), 21);
});

function image(pixels: [number, number, number, number][]): Uint8ClampedArray {
  return new Uint8ClampedArray(pixels.flat());
}

test('pickSeeds finds the dominant and the vibrant colour', () => {
  const px: [number, number, number, number][] = [];
  for (let i = 0; i < 900; i++) px.push([20, 22, 30, 255]); // dark navy fills most of the cover
  for (let i = 0; i < 100; i++) px.push([240, 60, 140, 255]); // a hot pink title
  const s = pickSeeds(image(px));
  assert.deepEqual(s.dominant, [20, 22, 30]);
  assert.deepEqual(s.vibrant, [240, 60, 140]);
});

test('pickSeeds reports no vibrant colour for grey artwork', () => {
  const px: [number, number, number, number][] = [];
  for (let i = 0; i < 500; i++) px.push([30, 30, 30, 255], [200, 200, 200, 255]);
  assert.equal(pickSeeds(image(px)).vibrant, null);
});

test('pickSeeds ignores transparent pixels and copes with an empty image', () => {
  assert.deepEqual(pickSeeds(image([[255, 0, 0, 0]])), { dominant: [24, 24, 28], vibrant: null });
});
