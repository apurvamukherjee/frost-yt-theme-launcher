import { fadeFactor, sleepLeft, startSleep, type SleepChoice, type SleepState } from '../shared/sleep.ts';
import { isPlaying, media, press, readTrack, songLeft } from './track.ts';

/** Stops the music after a while, fading it out first. Lives in the page because only the page can touch the audio. */
export class SleepTimer {
  state: SleepState = { mode: 'off' };
  private timer = 0;
  /** The volume before the fade began, restored once paused so the next play isn't silent. */
  private fadeFrom: number | null = null;
  /** What the fade last set. Any other volume was chosen since, by you or by the next song, and the fade carries on from it. */
  private faded: number | null = null;
  private trackKey: string | null = null;
  private lastLeft: number | null = null;

  constructor(private readonly onChange: () => void) {}

  set(choice: SleepChoice): void {
    this.restoreVolume();
    this.state = startSleep(choice, Date.now());
    this.trackKey = readTrack()?.key ?? null;
    this.lastLeft = null;
    window.clearInterval(this.timer);
    this.timer = this.state.mode === 'off' ? 0 : window.setInterval(() => this.tick(), 250);
    this.onChange();
  }

  left(): number | null {
    return sleepLeft(this.state, Date.now(), this.trackLeft());
  }

  private trackLeft(): number | null {
    const left = songLeft();
    return left === null ? null : (left / (media()?.playbackRate || 1)) * 1000;
  }

  private tick(): void {
    const key = readTrack()?.key ?? null;
    // "End of song": the next song already started before we caught the last moment of this one.
    if (this.state.mode === 'track' && key !== this.trackKey) {
      if (this.lastLeft !== null && this.lastLeft < 3000) return this.finish();
      this.trackKey = key;
    }
    const left = this.left();
    this.lastLeft = left;
    if (left === null) return;
    const m = media();
    if (left <= 600) return this.finish();
    if (!m || !isPlaying()) return;
    const f = fadeFactor(left);
    if (f < 1) {
      if (this.fadeFrom === null || m.volume !== this.faded) this.fadeFrom = m.volume;
      m.volume = this.fadeFrom * f;
      this.faded = m.volume;
    }
  }

  private finish(): void {
    if (isPlaying()) press('play');
    // Give YouTube Music a moment to pause before the volume comes back.
    window.setTimeout(() => this.restoreVolume(), 400);
    window.clearInterval(this.timer);
    this.timer = 0;
    this.state = { mode: 'off' };
    this.onChange();
  }

  private restoreVolume(): void {
    const m = media();
    if (m && this.fadeFrom !== null && m.volume === this.faded) m.volume = this.fadeFrom;
    this.fadeFrom = null;
  }
}
