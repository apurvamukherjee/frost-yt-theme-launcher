import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ear, FFT_SIZE } from '../src/content/visuals/ear.ts';

const RATE = 48000;
const DT = 1 / 60;

/** A spectrum with flat energy in the given ranges (Hz) and silence elsewhere. */
function spectrum(...parts: [lo: number, hi: number, db: number][]): Float32Array {
  const db = new Float32Array(FFT_SIZE / 2).fill(-140);
  for (const [lo, hi, level] of parts) for (let i = 0; i < db.length; i++) if (i * (RATE / FFT_SIZE) >= lo && i * (RATE / FFT_SIZE) <= hi) db[i] = level;
  return db;
}

const PAD: [number, number, number] = [300, 2600, -50];
const pad = spectrum(PAD);
const beat = (t: number, down = 0) => spectrum([300, 2600, PAD[2] - down], [40, 130, -18 - down - 90 * (t % 0.5)], [6000, 14000, -62 - down - 120 * (t % 0.25)]);

/** Runs the ear over `seconds` of sound and returns the times kicks landed. */
function listen(ear: Ear, seconds: number, at: (t: number) => Float32Array, gain = 1): number[] {
  const hits: number[] = [];
  for (let i = 0; i < seconds / DT; i++) {
    ear.feed(at(i * DT), RATE, DT, gain);
    if (ear.kickHit) hits.push(i * DT);
  }
  return hits;
}

test('hears one kick per beat, on the beat', () => {
  const hits = listen(new Ear(), 8, (t) => beat(t));
  assert.equal(hits.length, 16);
  for (const h of hits) assert.ok(Math.min(h % 0.5, 0.5 - (h % 0.5)) < 0.03, `kick at ${h}`);
});

test('a held bass note is one hit, not a stream of them', () => {
  assert.equal(listen(new Ear(), 5, () => spectrum([40, 130, -20])).length, 1);
});

test('energy tells a lone pad from a full mix, and settles when the music stops', () => {
  const quiet = new Ear();
  listen(quiet, 6, () => pad);
  const loud = new Ear();
  listen(loud, 6, (t) => beat(t));
  assert.ok(loud.energy > quiet.energy + 0.2, `${loud.energy} vs ${quiet.energy}`);
  for (let i = 0; i < 6 / DT; i++) loud.rest(DT);
  assert.ok(loud.energy < 0.02 && loud.bass < 0.02 && loud.bands.every((b) => b < 0.02));
});

test('a chorus still rises over a full verse', () => {
  const ear = new Ear();
  listen(ear, 6, (t) => beat(t));
  const chorus = ear.energy;
  listen(ear, 4, (t) => beat(t, 4));
  assert.ok(chorus > ear.energy + 0.1, `${chorus} vs ${ear.energy}`);
});

test('silence never moves anything', () => {
  const ear = new Ear();
  assert.deepEqual(listen(ear, 3, () => spectrum()), []);
  assert.ok(ear.energy < 0.01);
  const blank = new Ear();
  // What an AnalyserNode reports before any sound has reached it.
  assert.deepEqual(listen(blank, 1, () => new Float32Array(FFT_SIZE / 2).fill(-Infinity)), []);
  assert.ok(Number.isFinite(blank.energy));
});

test('turning the player down does not calm the visuals', () => {
  const full = new Ear();
  const low = new Ear();
  const a = listen(full, 6, (t) => beat(t));
  const b = listen(low, 6, (t) => beat(t, 20), 10);
  assert.equal(a.length, b.length);
  assert.ok(Math.abs(full.energy - low.energy) < 0.02);
});
