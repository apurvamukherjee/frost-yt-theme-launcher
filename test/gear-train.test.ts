import assert from 'node:assert/strict';
import { test } from 'node:test';
import { train } from '../src/shared/gear-train.ts';

const TURN = Math.PI * 2;
const turned = (from: number, to: number) => {
  const [a, b] = [train(from), train(to)];
  return (wheel: keyof typeof a) => (b[wheel] - a[wheel]) / TURN;
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('the watch’s gears keep the time: an hour at the centre is a minute at the fourth wheel', () => {
  near(turned(0, 3600)('centre'), 1);
  near(turned(0, 60)('fourth'), 1);
  near(turned(40_000, 40_060)('fourth'), 1);
});

test('meshed wheels turn against each other, and the barrel goes round once in six hours', () => {
  const by = turned(0, 3600);
  near(by('third'), -8);
  near(by('barrel'), -1 / 6);
});

test('each of six beats a second lets the escape wheel’s 18 teeth on by half a tooth', () => near(Math.abs(turned(100, 100 + 1 / 6)('escape')), 1 / 36));
