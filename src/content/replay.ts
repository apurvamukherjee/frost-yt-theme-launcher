import { countsAsPlay, parsePlays, PLAYS_KEY, prune, type Play } from '../shared/replay.ts';
import { isPlaying, media, songLength, type Track } from './track.ts';

/** Records what you listen to, for Frost Replay. Everything stays in chrome.storage.local. */
export class Recorder {
  private enabled = false;
  private track: Track | null = null;
  private id = '';
  private listened = 0;
  private lastT: number | null = null;
  private play: Play | null = null;
  private writes: Promise<void> = Promise.resolve();

  constructor() {
    document.addEventListener('timeupdate', () => this.tick(), true);
    // shortcut: a tab closed mid-song may lose the last few seconds of that song's minutes; the play itself is already saved.
    window.addEventListener('pagehide', () => this.finish());
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  setTrack(t: Track | null): void {
    // The bar's art loads after its title, so the song is who and what, not the track key.
    const id = t ? `${t.title}\u0000${t.artist}` : '';
    if (id === this.id) return;
    this.finish();
    this.track = t;
    this.id = id;
  }

  private tick(): void {
    const m = media();
    if (!this.enabled || !this.track?.title || !m || !isPlaying()) {
      this.lastT = null;
      return;
    }
    const now = m.currentTime;
    // Back to the start of the same song (repeat one): a new play.
    if (this.lastT !== null && now < 3 && this.lastT - now > 10) {
      this.finish();
      this.id = `${this.track.title}\u0000${this.track.artist}`;
    }
    const d = this.lastT === null ? 0 : now - this.lastT;
    // Only time that passes while playing counts, not seeks.
    if (d > 0 && d < 1.5) this.listened += d;
    this.lastT = now;
    if (!this.play && countsAsPlay(this.listened, songLength())) {
      this.play = { t: Date.now(), title: this.track.title, artist: this.track.artist, art: this.track.art, s: Math.round(this.listened) };
      const p = this.play;
      this.write((plays) => [...plays, p]);
    }
  }

  /** Close the song's session: settle its listened seconds, and start counting afresh. */
  private finish(): void {
    const p = this.play;
    if (p) {
      const s = Math.round(this.listened);
      this.write((plays) => plays.map((q) => (q.t === p.t && q.title === p.title ? { ...q, s } : q)));
    }
    this.play = null;
    this.listened = 0;
    this.lastT = null;
  }

  /** Writes run one after another so two quick updates can't overwrite each other. */
  private write(change: (plays: Play[]) => Play[]): void {
    this.writes = this.writes
      .then(async () => {
        const got = await chrome.storage.local.get(PLAYS_KEY);
        await chrome.storage.local.set({ [PLAYS_KEY]: prune(change(parsePlays(got[PLAYS_KEY])), Date.now()) });
      })
      .catch((err: unknown) => console.warn('Frost: could not save to your Replay history', err));
  }
}
