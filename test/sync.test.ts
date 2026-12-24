import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Timeline } from '../src/content/timeline.ts';
import type { Reading } from '../src/shared/clock.ts';

/*
 * A stand-in for the browser: one clock, a player that can be made to misbehave, and animations that keep time the way
 * Chrome's do. The checks ask the only question that matters: is what's drawn where the song is?
 */
let clock = 0;
const page = { performance: { now: () => clock } };
Object.defineProperty(globalThis, 'performance', { configurable: true, value: page.performance });

class FakeAnimation {
  playbackRate = 1;
  private start: number | null = null;
  private held: number | null = 0;
  readonly effect: { target: { ownerDocument: { defaultView: typeof page } } };
  constructor(view: typeof page) {
    this.effect = { target: { ownerDocument: { defaultView: view } } };
    this.view = view;
  }
  private readonly view: typeof page;
  set startTime(ms: number) {
    this.start = ms;
    this.held = null;
  }
  set currentTime(ms: number) {
    this.held = ms;
  }
  get currentTime(): number {
    return this.held ?? (this.view.performance.now() - this.start!) * this.playbackRate;
  }
  pause(): void {
    this.held = this.start === null ? (this.held ?? 0) : this.currentTime;
  }
  cancel(): void {}
}

class Player {
  t = 0;
  rate = 1;
  paused = true;
  /** Out of data: it says it's playing, but nothing moves. */
  starved = false;
  listeners: (() => void)[] = [];
  private lastTick = 0;

  read(): Reading {
    return { t: this.t, at: clock, rate: this.rate, running: !this.paused && !this.starved };
  }
  say(): void {
    for (const fn of this.listeners) fn();
  }
  /** Let `ms` pass a frame at a time, telling listeners the time four times a second as a player does. */
  run(ms: number, each: () => void = () => {}): void {
    for (const until = clock + ms; clock < until; ) {
      clock += 1000 / 60;
      if (!this.paused && !this.starved) this.t += (this.rate * (1000 / 60)) / 1000;
      if (clock - this.lastTick >= 250 && !this.paused) {
        this.lastTick = clock;
        this.say();
      }
      each();
    }
  }
}

function stage(view = page) {
  const player = new Player();
  const time = new Timeline();
  const a = new FakeAnimation(view);
  time.add({ animate: () => a } as unknown as Element, {}, 0, 200_000);
  player.listeners.push(() => time.follow(player.read()));
  let worst = 0;
  const watch = () => (worst = Math.max(worst, Math.abs(a.currentTime / 1000 - player.t)));
  return {
    player,
    watch,
    worst: () => {
      const w = worst;
      worst = 0;
      return w;
    },
  };
}

const FRAME = 0.021;

test('playing, pausing and picking up again', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  player.run(5000, watch);
  player.paused = true;
  player.say();
  player.run(3000, watch);
  player.paused = false;
  player.say();
  player.run(5000, watch);
  assert.ok(worst() < FRAME);
});

test('a jump lands at once, playing or paused', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  for (const t of [90, 3, 45.5, 0]) {
    player.t = t;
    player.say();
    player.run(400, watch);
  }
  player.paused = true;
  player.say();
  player.t = 120;
  player.say();
  player.run(400, watch);
  assert.ok(worst() < FRAME);
});

test('a section that repeats stays together however many times it goes round', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  for (let i = 0; i < 60; i++) {
    player.t = 30;
    player.say();
    player.run(4000, watch);
  }
  assert.ok(worst() < FRAME);
});

test('every speed, and changing it mid-line', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  for (const rate of [0.5, 0.75, 1, 1.25, 1.5, 2, 1]) {
    player.rate = rate;
    player.say();
    player.run(2500, watch);
  }
  assert.ok(worst() < FRAME);
});

test('waiting for data holds the words, and they go on with the music', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  player.run(2000, watch);
  player.starved = true;
  player.say();
  player.run(4000, watch);
  player.starved = false;
  player.say();
  player.run(2000, watch);
  assert.ok(worst() < FRAME);
});

test('a player that slips without a word is caught at its next tick', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  player.run(2000);
  // Three frames' worth of silence nobody announced.
  player.t -= 0.3;
  player.run(260);
  player.run(3000, watch);
  assert.ok(worst() < FRAME);
});

test('coming back to the tab after a long time away', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  player.run(1000, watch);
  // No frames and no ticks reach a page that isn't showing, and the song went its own way meanwhile.
  clock += 90_000;
  player.t += 71.4;
  player.say();
  player.run(3000, watch);
  assert.ok(worst() < FRAME);
});

test('a whole album without a pause does not drift', () => {
  const { player, watch, worst } = stage();
  player.paused = false;
  player.say();
  player.run(45 * 60_000, watch);
  assert.ok(worst() < FRAME);
});

test('the mini player keeps time on a clock of its own', () => {
  const { player, watch, worst } = stage({ performance: { now: () => clock - 123_456 } });
  player.paused = false;
  player.t = 12;
  player.say();
  player.run(4000, watch);
  player.t = 40;
  player.say();
  player.run(4000, watch);
  assert.ok(worst() < FRAME);
});
