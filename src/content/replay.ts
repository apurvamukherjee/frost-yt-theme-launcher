import { countsAsPlay, listenStep, parsePlays, PLAYS_KEY, prune, type Play } from '../shared/replay.ts';
import { isPlaying, readLibrary, songLength, songTime, type Track } from './track.ts';

/** Records what you listen to, for Verglas Replay. Everything stays in chrome.storage.local. */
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
    if (!this.enabled || !this.track?.title || this.track.ad || !isPlaying()) {
      this.lastT = null;
      return;
    }
    const now = songTime();
    const step = listenStep(this.lastT, now);
    if (step.restart) this.finish();
    this.listened += step.add;
    this.lastT = now;
    if (!this.play && countsAsPlay(this.listened, songLength())) {
      this.play = { t: Date.now(), title: this.track.title, artist: this.track.artist, art: this.track.art, s: Math.round(this.listened) };
      const { song } = readLibrary();
      if (song) this.play.v = song;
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
      .catch((err: unknown) => console.warn('Verglas: could not save to your Replay history', err));
  }
}
