(() => {
  document.querySelectorAll('#frost-backdrop,#frost-caption,#frost-peek,#frost-room,.frost-dock-btn,.frost-sleep-chip').forEach((e) => e.remove());
  const css = document.createElement('style');
  css.textContent = '#guide-content ytmusic-guide-section-renderer:nth-of-type(n+2), ytmusic-settings-button, #right-content yt-img-shadow, ytmusic-carousel-shelf-basic-header-renderer .strapline { visibility: hidden !important }';
  document.head.append(css);
  window.__errs = [];
  // Shows the mini player in a frame on the page, where a screenshot can see it, instead of its own window.
  window.__miniFrame = (w = 320, h = 420) => {
    document.getElementById('mini-frame')?.remove();
    const f = document.createElement('iframe'); f.id = 'mini-frame';
    f.style.cssText = `position:fixed;right:60px;top:110px;width:${w}px;height:${h}px;border:0;border-radius:14px;z-index:2147483600;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.12)`;
    document.body.append(f); f.contentWindow.close = () => f.remove();
    f.contentWindow.Element.prototype.animate = Element.prototype.animate;
    Object.defineProperty(window, 'documentPictureInPicture', { configurable: true, value: { requestWindow: async () => f.contentWindow, window: null } });
  };
  // The page swaps animate() for a stand-in of its own; the real extension runs apart from the page and keeps Chrome's.
  const clean0 = document.createElement('iframe'); clean0.hidden = true; document.body.append(clean0);
  Element.prototype.animate = clean0.contentWindow.Element.prototype.animate;
  window.__native = /native code/.test(Function.prototype.toString.call(Element.prototype.animate));
  addEventListener('error', (e) => __errs.push(e.message));
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const t = (s) => `[${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`;
  // Placeholder lines, written for these pictures. A number after ~ holds the word that long.
  const verse = [[0, 'These are placeholder words'], [3.2, 'They light up one by one'], [6.4, 'And when a voice lets go ~2.4'], [11.2, 'the line can hold it too (hold it too)'], [15.2, 'Nothing here is from a song'],
    [18.4, 'It only shows how lyrics move'], [21.6, 'quick little words go running by in a row'], [24, 'then slow ~2.6'], [28, ''], [36, 'शाम ढली तो रंग उड़े'], [40, 'छत पर बैठे हम और तुम'], [44, 'Back to the top again']];
  const lines = [];
  for (let k = 0; k < 5; k++) for (const [at, text] of verse) lines.push([4 + k * 48 + at, text]);
  const clean = (x) => x.replace(/ ~[\d.]+/g, '');
  const lrc = lines.map(([s, w]) => t(s) + clean(w)).join('\n');
  const file = `version: '1.0'\nmetadata:\n  title: x\n  artist: x\nlines:\n` + lines.map(([s, w], i) => {
    const next = lines[i + 1]?.[0] ?? s + 4;
    if (!w) return `- text: ''\n  start_ms: ${s * 1000}\n`;
    const held = Number(/~([\d.]+)/.exec(w)?.[1] ?? 0);
    const words = clean(w).split(' ');
    const room = Math.max(0.5 * (words.length - 1), Math.min(next - s - 0.3, words.length * 0.55) - held);
    const letters = words.slice(0, held ? -1 : undefined).reduce((n, x) => n + x.length + 1, 0);
    let at = s;
    const out = words.map((x, j) => {
      const last = j === words.length - 1;
      const len = held && last ? held : (room * (x.length + 1)) / letters;
      const row = `  - text: '${x}${last ? '' : ' '}'\n    start_ms: ${Math.round(at * 1000)}\n    end_ms: ${Math.round((at + len) * 1000)}\n`;
      at += len;
      return row;
    });
    return `- text: ${clean(w)}\n  start_ms: ${Math.round(s * 1000)}\n  end_ms: ${Math.round(at * 1000)}\n  words:\n${out.join('')}`;
  }).join('') + 'plain: |-\n  x\n';
  // Films the page a frame at a time: the song's clock and every running animation move only when told to.
  window.__film = {
    t: 0, now: 0, playing: true, local: new Map(), due: [],
    start(t) {
      const v = document.querySelector('video'), f = this; v.pause(); this.t = t; this.v = v;
      const own = (k, d) => Object.defineProperty(v, k, { configurable: true, ...d });
      own('currentTime', { get: () => f.t, set: (x) => { f.t = x; } }); own('paused', { get: () => !f.playing }); own('seeking', { get: () => true });
      this.real = window.setTimeout; window.setTimeout = (fn, ms = 0, ...a) => { f.due.push([f.now + ms, () => fn(...a)]); return 1e9 + f.due.length; };
      v.dispatchEvent(new Event('play')); this.step(0);
    },
    grab() { for (const a of document.getAnimations()) if (a.playState === 'running') { const at = a.currentTime ?? 0; a.pause(); this.local.set(a, at); } },
    step(dt) {
      this.now += dt * 1000; if (this.playing) this.t += dt;
      for (const [a, at] of [...this.local]) { const next = at + dt * 1000; a.currentTime = next; this.local.set(a, next); if (next >= a.effect.getComputedTiming().endTime) { a.finish(); this.local.delete(a); } }
      const ready = this.due.filter((d) => d[0] <= this.now); this.due = this.due.filter((d) => d[0] > this.now); ready.forEach((d) => d[1]());
      this.v.dispatchEvent(new Event('timeupdate')); this.grab();
      return +this.t.toFixed(2);
    },
    key(code, key = code) { document.getElementById('frst-room').dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true })); this.grab(); },
  };
  window.__lyrics = window.__lyrics || 'words';
  // Checks what is drawn against the times in the lyrics, frame by frame.
  const timed = file.split(/^- /m).slice(1).map((b) => ({ start: Number(/start_ms: (\d+)/.exec(b)[1]) / 1000, words: [...b.matchAll(/  - text: '(.*)'\n    start_ms: (\d+)\n    end_ms: (\d+)/g)].map((m) => ({ text: m[1].trim(), s: m[2] / 1000, e: m[3] / 1000 })) }));
  window.__probe = (ms, root = '.frst-room-line .frst-live, .frst-ly-line.is-active') => new Promise((done) => {
    const v = document.querySelector('video'), errs = [], wrongLine = [], began = performance.now(); let frames = 0, gaps = 0, last = began;
    const look = () => {
      const now = performance.now(); frames++; if (now - last > 34) gaps++; last = now;
      const t = v.currentTime;
      const k = timed.findLastIndex((l) => l.start - 0.2 <= t);
      const el = [...document.querySelectorAll(root), ...(document.getElementById('mini-frame')?.contentDocument.querySelectorAll(window.__mini ? '.frst-live' : 'none') ?? [])].map((r) => r.matches('.frst-ly-line') ? r : r).find((r) => r.querySelector('.is-singing') && r.offsetWidth);
      const sung = el && [...el.querySelectorAll('.is-singing')].find((x) => !x.hasAttribute('aria-hidden'));
      if (sung && k >= 0 && timed[k].words.length) {
        const said = [...sung.querySelectorAll('.frst-w')].map((w) => w.textContent);
        const want = timed[k].words.map((w) => w.text);
        const edge = Math.min(...timed.map((l) => Math.min(Math.abs(l.start - 0.2 - t), Math.abs(l.start - t))));
        if (said.join(' ') !== want.join(' ')) { if (edge > 0.25) wrongLine.push([+t.toFixed(2), said.join(' ').slice(0, 20)]); }
        else [...sung.querySelectorAll('.frst-w')].forEach((w, i) => {
          const p = 1 - parseFloat(getComputedStyle(w).maskPosition) / 100, { s, e } = timed[k].words[i];
          if (p > 0.02 && p < 0.98) errs.push((s - 0.05 + p * (e - s) - t) * 1000);
        });
      }
      if (now - began < ms) requestAnimationFrame(look);
      else { errs.sort((a, b) => a - b); const at = (q) => errs.length ? Math.round(errs[Math.floor((errs.length - 1) * q)]) : null; done({ frames, gaps, n: errs.length, p1: at(0.01), p50: at(0.5), p99: at(0.99), min: at(0), max: at(1), wrongLine: wrongLine.length, eg: wrongLine.slice(0, 3), t: +v.currentTime.toFixed(2) }); }
    };
    requestAnimationFrame(look);
  });
  const real = window.fetch; window.__fetch = real;
  window.fetch = function (u, ...a) {
    const s = typeof u === 'string' ? u : u?.url || String(u);
    if (!s.startsWith('https://lrclib.net')) return real.call(this, u, ...a);
    const p = new URL(s).searchParams;
    return Promise.resolve(new Response(JSON.stringify([{ trackName: p.get('track_name') || '', artistName: p.get('artist_name') || '', duration: 0, instrumental: false, plainLyrics: null, syncedLyrics: lrc, lyricsfile: window.__lyrics === 'words' ? file : null, hasWordSync: window.__lyrics === 'words' }])));
  };
  const mute = document.querySelector('ytmusic-player-bar .volume');
  if (mute?.title === 'Mute') mute.click();
})();
(() => {
const listeners = [], stores = { sync: {}, local: {} }, changed = [];
const area = (n) => ({ async get(k) { const s = stores[n]; const ks = k == null ? Object.keys(s) : [].concat(k); return structuredClone(Object.fromEntries(ks.filter((x) => x in s).map((x) => [x, s[x]]))); },
  async set(o) { const ch = {}; for (const [k, v] of Object.entries(structuredClone(o))) { ch[k] = { oldValue: stores[n][k], newValue: v }; stores[n][k] = v; } setTimeout(() => changed.forEach((f) => f(ch, n))); }, async remove(k) { for (const x of [].concat(k)) delete stores[n][x]; } });
const ev = (a = []) => ({ addListener: (f) => a.push(f) });
const chrome = { storage: { sync: area('sync'), local: area('local'), onChanged: ev(changed) },
  runtime: { id: 'preview', onInstalled: ev(), getManifest: () => ({ version: '2.0.0' }), getURL: (u) => u, onMessage: ev(listeners),
    sendMessage: (msg) => new Promise((res) => { let kept = false; for (const f of listeners) if (f(msg, { id: 'preview', tab: { url: location.href } }, res) === true) kept = true; if (!kept) setTimeout(res, 50); }) },
  commands: { onCommand: ev(), getAll: async () => [['play-pause','Play or pause','⇧⌘8'],['previous-track','Previous track','⇧⌘7'],['next-track','Next track','⇧⌘9'],['like-track','Like the song playing',''],['loop-section','Repeat a section: start, end, stop','']].map(([name,description,shortcut]) => ({name,description,shortcut})) }, notifications: { onClicked: ev(), onButtonClicked: ev(), async clear() {}, async create() {} }, tabs: { async create() {}, async query() { return []; } }, windows: {},
  i18n: { detectLanguage: async (t) => { const d = await (await LanguageDetector.create()).detect(t); return { languages: d.slice(0, 2).map((x) => ({ language: x.detectedLanguage, percentage: x.confidence * 100 })) }; } } };
window.__frost = { stores, listeners, change: (p) => chrome.storage.sync.set({ 'frost:settings': { ...(stores.sync['frost:settings'] ?? {}), ...p } }) };
const st = document.createElement('style'); st.id = 'frst-preview-css'; st.textContent = "/*\n * The parts of Frost that move with the song, used on the page and again inside the mini player's own window:\n * the sung line, and the faces of the transport buttons.\n */\n\n/* A spring with a little give, for things you press. */\n:root {\n  --frst-pop: linear(0, 0.101, 0.329, 0.592, 0.826, 1, 1.105, 1.149, 1.148, 1.12, 1.08, 1.042, 1.011, 0.99, 0.979, 0.977, 0.979, 0.985, 0.991, 0.996, 1);\n}\n\n/* ---------- The sung line ---------- */\n\n.frst-sung {\n  position: relative;\n  isolation: isolate;\n  display: block;\n  transform-origin: 0 50%;\n}\n/* Light behind the words, in the song's own colour. */\n.frst-sung::before {\n  content: '';\n  position: absolute;\n  z-index: -1;\n  inset: -1em -1.6em;\n  /* Steps that ease off, so there's no edge to see. */\n  background: radial-gradient(closest-side, color-mix(in srgb, var(--frst-glow, transparent) 34%, transparent), color-mix(in srgb, var(--frst-glow, transparent) 21%, transparent) 38%, color-mix(in srgb, var(--frst-glow, transparent) 7%, transparent) 72%, transparent);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-w {\n  position: relative;\n  display: inline-block;\n  max-width: 100%;\n}\n/* Backing vocals, as lyrics write them in brackets: quieter. */\n.frst-w.is-aside {\n  font-size: 0.86em;\n  font-weight: 500;\n}\n.frst-w i {\n  display: inline-block;\n  font-style: inherit;\n  white-space: pre;\n}\n/* Word by word: each word is a window onto a strip that is lit on the left and dim on the right, and singing slides the\n   strip along. At 100% the word is dim and at 0% it's lit, whatever its width. */\n.frst-sung.is-timed.is-singing .frst-w {\n  --edge: 0.55em;\n  /* Room for the glow of a held word inside the mask. */\n  padding: 0.3em 0.34em;\n  margin: -0.3em -0.34em;\n  -webkit-mask: linear-gradient(90deg, #000 calc(50% - var(--edge) / 2), rgba(0, 0, 0, 0.34) calc(50% + var(--edge) / 2)) 100% 0 / calc(200% + var(--edge)) 100% no-repeat;\n  mask: linear-gradient(90deg, #000 calc(50% - var(--edge) / 2), rgba(0, 0, 0, 0.34) calc(50% + var(--edge) / 2)) 100% 0 / calc(200% + var(--edge)) 100% no-repeat;\n}\n.frst-w[data-text]::after {\n  content: attr(data-text);\n  position: absolute;\n  inset: 0;\n  padding: inherit;\n  white-space: nowrap;\n  color: transparent;\n  text-shadow: 0 0 0.16em color-mix(in srgb, var(--frst-text, #fff) 70%, transparent), 0 0 0.6em var(--frst-glow, #fff);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-dots {\n  display: inline-flex;\n  gap: 0.24em;\n  padding: 0.34em 0.1em;\n}\n.frst-dots[hidden] {\n  display: none;\n}\n.frst-dots i {\n  width: 0.3em;\n  height: 0.3em;\n  border-radius: 50%;\n  background: currentColor;\n  opacity: 0.28;\n}\n/* One line at a time: the leaving line is taken out of the flow, so the place is the size of the new one. */\n.frst-live {\n  position: relative;\n  min-width: 0;\n}\n.frst-live .frst-sung {\n  transform-origin: 50% 50%;\n}\n\n/* ---------- Buttons ---------- */\n\n.frst-key {\n  --mx: 0.5;\n  --my: 0.5;\n  all: unset;\n  box-sizing: border-box;\n  position: relative;\n  isolation: isolate;\n  flex: none;\n  display: inline-grid;\n  place-items: center;\n  width: 40px;\n  height: 40px;\n  border-radius: 999px;\n  color: var(--frst-text, #fff);\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n  transition: scale 620ms var(--frst-pop), color 200ms ease, border-radius 620ms var(--frst-pop), opacity 200ms ease;\n}\n/* Down fast, back up on the spring above. */\n.frst-key:active {\n  scale: 0.86;\n  transition: scale 90ms ease-out, color 200ms ease;\n}\n.frst-key[hidden] {\n  display: none;\n}\n.frst-key:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.frst-key:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 3px;\n}\n/* Glass lit from wherever the pointer is. */\n.frst-key::before {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: -1;\n  border-radius: inherit;\n  background: radial-gradient(circle at calc(var(--mx) * 100%) calc(var(--my) * 100%), color-mix(in srgb, var(--frst-text, #fff) 26%, transparent), color-mix(in srgb, var(--frst-text, #fff) 8%, transparent) 70%);\n  box-shadow: inset 0 0.5px 0 color-mix(in srgb, var(--frst-text, #fff) 34%, transparent), inset 0 0 0 0.5px color-mix(in srgb, var(--frst-text, #fff) 12%, transparent);\n  opacity: 0;\n  scale: 0.8;\n  transition: opacity 180ms ease, scale 420ms var(--frst-pop);\n}\n.frst-key:not(:disabled):hover::before,\n.frst-key:focus-visible::before {\n  opacity: 1;\n  scale: 1;\n}\n.frst-key > svg {\n  width: 22px;\n  height: 22px;\n  /* The face leans a little toward the pointer. */\n  translate: calc((var(--mx) - 0.5) * 3px) calc((var(--my) - 0.5) * 3px);\n  transition: translate 200ms ease-out;\n}\n.frst-key:not(:hover) > svg {\n  translate: 0 0;\n}\n.frst-ring {\n  position: absolute;\n  inset: 0;\n  z-index: -2;\n  border-radius: inherit;\n  box-shadow: inset 0 0 0 1.5px var(--frst-accent, #9db4ff), 0 0 16px var(--frst-glow, transparent);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-spark {\n  position: absolute;\n  left: 50%;\n  top: 50%;\n  width: 5px;\n  height: 5px;\n  margin: -2.5px;\n  border-radius: 50%;\n  background: var(--frst-accent, #9db4ff);\n  pointer-events: none;\n}\n.frst-spark.is-small {\n  width: 3px;\n  height: 3px;\n  margin: -1.5px;\n  background: var(--frst-text, #fff);\n}\n\n/* Play: a lit button in the song's own colour. Round to start, and squarer while the music runs. */\n.frst-key.is-play {\n  width: 68px;\n  height: 68px;\n  border-radius: 34px;\n  color: var(--frst-on-accent, #0b0d14);\n  background: linear-gradient(180deg, color-mix(in srgb, var(--frst-accent, #9db4ff), #fff 26%), var(--frst-accent, #9db4ff) 58%, color-mix(in srgb, var(--frst-accent, #9db4ff), #000 10%));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(0, 0, 0, 0.16), 0 10px 26px -8px var(--frst-glow, rgba(0, 0, 0, 0.5)), 0 6px 14px -8px rgba(0, 0, 0, 0.6);\n}\n.frst-key.is-play.is-on {\n  border-radius: 24px;\n}\n.frst-key.is-play::before {\n  z-index: 0;\n  scale: 1;\n  background: radial-gradient(circle at calc(var(--mx) * 100%) calc(var(--my) * 100%), rgba(255, 255, 255, 0.5), transparent 62%);\n  box-shadow: none;\n}\n.frst-key.is-play > svg {\n  position: relative;\n  width: 32px;\n  height: 32px;\n}\n.frst-key.is-skip {\n  width: 56px;\n  height: 56px;\n}\n.frst-key.is-skip > svg {\n  width: 36px;\n  height: 36px;\n}\n.frst-key.is-tool {\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-key.is-tool:not(:disabled):hover {\n  color: var(--frst-text, #fff);\n}\n.frst-key.is-tool:is([aria-pressed='true'], .is-on) {\n  color: var(--frst-accent, #9db4ff);\n}\n.frst-key.is-tool:is([aria-pressed='true'], .is-on)::before {\n  opacity: 1;\n  scale: 1;\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 18%, transparent);\n  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--frst-accent, #9db4ff) 34%, transparent);\n}\n\n.frst-glyph {\n  overflow: visible;\n  fill: currentColor;\n  stroke: currentColor;\n  stroke-width: 1.9;\n  stroke-linejoin: round;\n  stroke-linecap: round;\n}\n/* A triangle in two halves, and the two bars they turn into. */\n.frst-glyph.is-play path {\n  transition: d 420ms var(--frst-pop);\n}\n.is-on > .frst-glyph .is-l {\n  d: path('M7.6 5.6 L9.6 5.6 L9.6 18.4 L7.6 18.4 Z');\n}\n.is-on > .frst-glyph .is-r {\n  d: path('M14.4 5.6 L16.4 5.6 L16.4 18.4 L14.4 18.4 Z');\n}\n.frst-glyph.is-skip {\n  stroke-width: 1.7;\n}\n.frst-glyph.is-back {\n  scale: -1 1;\n}\n.frst-glyph .is-0 {\n  transform: translate(8.1px, 12px);\n  opacity: 0;\n}\n.frst-glyph .is-1 {\n  transform: translate(8.1px, 12px);\n}\n.frst-glyph .is-2 {\n  transform: translate(15.6px, 12px);\n}\n.frst-glyph.is-heart {\n  stroke-width: 1.8;\n}\n.frst-glyph .is-line,\n.frst-glyph.is-lines path {\n  fill: none;\n}\n.frst-glyph.is-lines .is-solid {\n  fill: currentColor;\n}\n.frst-glyph .is-fill {\n  transform-box: fill-box;\n  transform-origin: 50% 55%;\n  scale: 0;\n  opacity: 0;\n  transition: scale 420ms var(--frst-pop), opacity 120ms ease;\n}\n[aria-pressed='true'] > .frst-glyph .is-fill {\n  scale: 1;\n  opacity: 1;\n}\n.frst-glyph .is-c {\n  fill: none;\n  transform-box: fill-box;\n  transform-origin: 50% 50%;\n  transition: rotate 520ms var(--frst-pop);\n}\n.is-on > .frst-glyph .is-c {\n  rotate: 180deg;\n}\n\n/* ---------- The song as a line ---------- */\n\n.frst-seek {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 14px;\n}\n.frst-seek .frst-time {\n  min-width: 34px;\n  font-size: 12.5px;\n  font-weight: 600;\n  letter-spacing: 0;\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-seek .frst-time:last-child {\n  text-align: right;\n}\n.frst-seek-bar {\n  position: relative;\n  display: block;\n  height: 22px;\n}\n.frst-seek-rail {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 50%;\n  height: 6px;\n  translate: 0 -50%;\n  border-radius: 99px;\n  overflow: hidden;\n  background: color-mix(in srgb, var(--frst-text, #fff) 17%, transparent);\n  transition: height 420ms var(--frst-pop);\n}\n.frst-seek-bar:hover .frst-seek-rail,\n.frst-seek-bar:has(:focus-visible) .frst-seek-rail {\n  height: 12px;\n}\n.frst-seek-run,\n.frst-seek-fill {\n  position: absolute;\n  inset: 0;\n  border-radius: 99px;\n}\n.frst-seek-fill {\n  translate: -100% 0;\n  /* Brightest at the playhead. */\n  background: linear-gradient(90deg, color-mix(in srgb, var(--frst-accent, #9db4ff) 72%, transparent), var(--frst-accent, #9db4ff) 60%, color-mix(in srgb, var(--frst-accent, #9db4ff), var(--frst-text, #fff) 36%));\n}\n.frst-seek-input {\n  -webkit-appearance: none;\n  appearance: none;\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  margin: 0;\n  opacity: 0;\n  cursor: pointer;\n}\n.frst-seek-input::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  width: 1px;\n  height: 22px;\n}\n.frst-seek-input:disabled {\n  cursor: default;\n}\n.frst-seek-bar:has(:focus-visible) {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 2px;\n  border-radius: 8px;\n}\n/* The section that repeats, between its two flags. */\n.frst-seek-section {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  min-width: 2px;\n  box-sizing: border-box;\n  border-inline: 2px solid var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-text, #fff) 14%, transparent);\n  border-radius: 4px;\n  pointer-events: none;\n}\n.frst-seek-section[hidden] {\n  display: none;\n}\n.frst-seek-section.is-open {\n  border-right: 0;\n  border-radius: 1px;\n}\n.frst-seek-section b {\n  position: absolute;\n  bottom: calc(100% + 1px);\n  font-size: 10px;\n  font-weight: 800;\n  line-height: 1;\n  color: var(--frst-text, #fff);\n}\n.frst-seek-section b:first-child {\n  left: -4px;\n}\n.frst-seek-section b:last-child {\n  right: -4px;\n}\n.frst-seek-section.is-open b:last-child {\n  display: none;\n}\n.frst-seek-tip {\n  position: absolute;\n  left: 0;\n  bottom: calc(100% + 9px);\n  translate: -50% 0;\n  display: grid;\n  justify-items: center;\n  gap: 1px;\n  width: max-content;\n  max-width: 300px;\n  padding: 7px 13px 8px;\n  border-radius: 13px;\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-raised, #262a36) 94%, transparent);\n  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--frst-text, #fff) 14%, transparent), 0 14px 34px -12px rgba(0, 0, 0, 0.7);\n  pointer-events: none;\n}\n.frst-seek-tip[hidden] {\n  display: none;\n}\n.frst-seek-tip b {\n  font-size: 13px;\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n}\n.frst-seek-tip span {\n  max-width: 100%;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-seek-tip span:empty {\n  display: none;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .frst-key,\n  .frst-key *,\n  .frst-key::before,\n  .frst-seek-rail {\n    transition: none !important;\n  }\n  .frst-key:active {\n    scale: 1;\n    opacity: 0.7;\n  }\n}\n/*\n * Frost for YouTube Music.\n * Everything is scoped under html.frst-on, which the content script adds once\n * settings load, so turning Frost off restores the stock look without a reload.\n * Palette variables (--frst-bg, --frst-accent, ...) are written to <html> by script.\n */\n\n\n\n\n\n/* ---------- Tokens ---------- */\n\nhtml.frst-on {\n  --frst-ui: Roboto, 'Noto Naskh Arabic UI', Arial, sans-serif;\n  --frst-display: Roboto, Arial, sans-serif;\n  /* The Listening Room and the lyrics speak in a face of their own. */\n  --frst-voice: 'Frost Figtree', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', Roboto, sans-serif;\n  --frst-mono: ui-monospace, 'SF Mono', Menlo, monospace;\n  --frst-radius: 14px;\n  --frst-gap: 12px;\n  --frst-bar-h: 72px;\n  --frst-ease: cubic-bezier(0.22, 1, 0.36, 1);\n\n  /* Glass \"off\": solid surfaces. */\n  --frst-mat: var(--frst-surface);\n  --frst-mat-side: var(--frst-bg);\n  --frst-mat-raised: var(--frst-raised);\n  --frst-filter: none;\n  --frst-edge: inset 0 0 0 0.5px var(--frst-sep);\n  --frst-dock: var(--frst-surface);\n  --frst-bar-fill: var(--frst-bg);\n}\nhtml.frst-glass-regular {\n  --frst-mat: color-mix(in srgb, var(--frst-surface) 66%, transparent);\n  --frst-mat-side: color-mix(in srgb, var(--frst-bg) 55%, transparent);\n  --frst-mat-raised: color-mix(in srgb, var(--frst-raised) 78%, transparent);\n  --frst-filter: blur(30px) saturate(180%);\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.14), inset 0 0 0 0.5px var(--frst-sep);\n  --frst-dock: color-mix(in srgb, var(--frst-surface) 84%, transparent);\n  --frst-bar-fill: color-mix(in srgb, var(--frst-bg) 86%, transparent);\n}\nhtml.frst-glass-clear {\n  --frst-mat: color-mix(in srgb, var(--frst-surface) 34%, transparent);\n  --frst-mat-side: color-mix(in srgb, var(--frst-bg) 30%, transparent);\n  --frst-mat-raised: color-mix(in srgb, var(--frst-raised) 55%, transparent);\n  --frst-filter: blur(24px) saturate(160%) brightness(0.85);\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.22), inset 0 0 0 0.5px rgba(255, 255, 255, 0.08);\n  --frst-dock: color-mix(in srgb, var(--frst-surface) 66%, transparent);\n  --frst-bar-fill: color-mix(in srgb, var(--frst-bg) 72%, transparent);\n}\n\nhtml.frst-type-system {\n  --frst-ui: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, sans-serif;\n  --frst-display: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', Roboto, sans-serif;\n}\nhtml.frst-type-editorial {\n  --frst-ui: 'Frost Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;\n  --frst-display: 'Frost Fraunces', Georgia, serif;\n  --frst-voice: 'Frost Fraunces', Georgia, serif;\n}\n\n/* ---------- Map YouTube Music's own variables onto the palette ---------- */\n\nhtml.frst-on,\nhtml.frst-on body,\nhtml.frst-on ytmusic-app {\n  --ytmusic-general-background-a: transparent !important;\n  --ytmusic-general-background-c: transparent !important;\n  --ytmusic-brand-background-solid: var(--frst-surface) !important;\n  --ytmusic-player-page-background: transparent !important;\n  --ytmusic-player-bar-background: transparent !important;\n  --ytmusic-nav-bar: var(--frst-mat-side) !important;\n  --ytmusic-search-background: var(--frst-mat-raised) !important;\n  --ytmusic-search-border: var(--frst-sep) !important;\n  --ytmusic-text-primary: var(--frst-text) !important;\n  --ytmusic-text-secondary: var(--frst-text2) !important;\n  --ytmusic-text-disabled: var(--frst-text3) !important;\n  --ytmusic-divider: var(--frst-sep) !important;\n  --ytmusic-call-to-action: var(--frst-accent) !important;\n  --ytmusic-themed-blue: var(--frst-accent) !important;\n  --ytmusic-brand-link-text: var(--frst-accent) !important;\n  --ytmusic-setting-item-toggle-active: var(--frst-accent) !important;\n  --ytmusic-detail-header: transparent !important;\n  --ytmusic-menu-item-focus-background-color: var(--frst-sep) !important;\n  scrollbar-color: color-mix(in srgb, var(--frst-text) 22%, transparent) transparent;\n}\n\nhtml.frst-on body {\n  background: var(--frst-bg) !important;\n  isolation: isolate;\n}\n\n/* ---------- Light appearance ---------- */\n/* YouTube Music only ships dark, so parts of it paint white directly; point those at the palette. */\n\nhtml.frst-light {\n  color-scheme: light;\n}\nhtml.frst-light,\nhtml.frst-light body,\nhtml.frst-light ytmusic-app {\n  --ytmusic-color-white1: var(--frst-text) !important;\n  --ytmusic-color-white1-alpha70: var(--frst-text2) !important;\n  --ytmusic-color-white1-alpha50: var(--frst-text2) !important;\n  --ytmusic-color-white1-alpha30: var(--frst-text3) !important;\n  --ytmusic-color-white1-alpha10: var(--frst-sep) !important;\n  --yt-spec-text-primary: var(--frst-text) !important;\n  --yt-spec-text-secondary: var(--frst-text2) !important;\n  --yt-spec-text-disabled: var(--frst-text3) !important;\n  --yt-spec-icon-active-other: var(--frst-text) !important;\n  --yt-spec-icon-inactive: var(--frst-text2) !important;\n  --yt-spec-icon-disabled: var(--frst-text3) !important;\n  --yt-spec-10-percent-layer: var(--frst-sep) !important;\n  --yt-spec-badge-chip-background: color-mix(in srgb, var(--frst-text) 6%, transparent) !important;\n  --yt-spec-menu-background: var(--frst-raised) !important;\n  --yt-spec-raised-background: var(--frst-raised) !important;\n  --yt-spec-general-background-a: var(--frst-bg) !important;\n  --iron-icon-fill-color: currentColor;\n}\nhtml.frst-light ytmusic-app {\n  color: var(--frst-text);\n}\n/* Parts YouTube Music paints white whatever its colours say. */\nhtml.frst-light .ytSpecButtonShapeNextMono:is(.ytSpecButtonShapeNextText, .ytSpecButtonShapeNextTonal, .ytSpecButtonShapeNextOutline),\nhtml.frst-light #guide-button yt-icon,\nhtml.frst-light ytmusic-menu-popup-renderer yt-icon {\n  color: var(--frst-text) !important;\n}\nhtml.frst-light .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextOutline {\n  border-color: var(--frst-text3) !important;\n}\nhtml.frst-light .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextTonal {\n  background-color: color-mix(in srgb, var(--frst-text) 8%, transparent) !important;\n}\nhtml.frst-light ytmusic-navigation-button-renderer button {\n  background-color: color-mix(in srgb, var(--frst-text) 6%, transparent) !important;\n}\nhtml.frst-light ytmusic-carousel-shelf-renderer :is(.next-items-button, .previous-items-button) {\n  border-color: var(--frst-sep) !important;\n}\nhtml.frst-light ytmusic-responsive-list-item-renderer .index,\nhtml.frst-light yt-checkbox-renderer yt-icon {\n  color: var(--frst-text2) !important;\n}\n/* Album rows have no cover, so their play icon sits on the page itself. */\nhtml.frst-light .left-items:has(> .index) ytmusic-play-button-renderer .icon {\n  color: var(--frst-text) !important;\n}\nhtml.frst-light ytmusic-responsive-header-renderer ytmusic-play-button-renderer .icon {\n  color: var(--frst-bg) !important;\n}\n/* The logo is a picture with white lettering: lay dark lettering of the same shape over it. */\nhtml.frst-light ytmusic-logo a {\n  position: relative;\n}\nhtml.frst-light ytmusic-logo a::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background: linear-gradient(90deg, transparent 36%, var(--frst-text) 36%);\n  -webkit-mask: url('https://music.youtube.com/img/on_platform_logo_dark.svg') 0 0 / 100% 100% no-repeat;\n  mask: url('https://music.youtube.com/img/on_platform_logo_dark.svg') 0 0 / 100% 100% no-repeat;\n}\nhtml.frst-light.frst-glass-clear {\n  --frst-filter: blur(24px) saturate(160%) brightness(1.04);\n}\nhtml.frst-light.frst-glass-regular,\nhtml.frst-light.frst-glass-clear {\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.7), inset 0 0 0 0.5px var(--frst-sep);\n}\n\nhtml.frst-type-system ytmusic-app,\nhtml.frst-type-system ytmusic-app *,\nhtml.frst-type-editorial ytmusic-app,\nhtml.frst-type-editorial ytmusic-app * {\n  font-family: var(--frst-ui) !important;\n}\n/* The words in the Lyrics tab keep their own. */\nhtml.frst-on ytmusic-app .frst-ly-scroll,\nhtml.frst-on ytmusic-app .frst-ly-scroll * {\n  font-family: var(--frst-voice) !important;\n}\nhtml.frst-type-system ytmusic-app {\n  -webkit-font-smoothing: antialiased;\n  letter-spacing: -0.005em;\n}\n\n/* ---------- Album backdrop (Frost's own layers) ---------- */\n\n#frst-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: -1;\n  pointer-events: none;\n  overflow: hidden;\n  display: none;\n}\nhtml.frst-on.frst-backdrop #frst-backdrop {\n  display: block;\n}\n/* A tiny canvas, blurred once by script and stretched to fit; see backdrop.ts. */\n.frst-bd-layer {\n  position: absolute;\n  left: -12%;\n  top: -12%;\n  width: 124%;\n  height: 124%;\n  object-fit: cover;\n  opacity: 0;\n  transition: opacity 1.4s var(--frst-ease, ease);\n}\n#frst-backdrop .frst-bd-layer.is-shown {\n  opacity: calc(var(--frst-bd-strength, 0.55) * 0.8);\n}\n#frst-backdrop::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background:\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 45%, transparent), color-mix(in srgb, var(--frst-bg) 82%, transparent) 80%);\n}\n/* The blurred cover drifts slowly, like Apple Music's animated art. */\n@media (prefers-reduced-motion: no-preference) {\n  html.frst-motion .frst-bd-layer {\n    animation: frst-drift 48s ease-in-out infinite alternate;\n  }\n  html.frst-motion .frst-bd-layer + .frst-bd-layer {\n    animation-duration: 56s;\n    animation-direction: alternate-reverse;\n  }\n  /* The light holds still with the music, and costs nothing while it does. Under the room it isn't seen at all. */\n  html:not(.frst-playing) .frst-bd-layer,\n  html.frst-room-open #frst-backdrop .frst-bd-layer {\n    animation-play-state: paused;\n  }\n}\nhtml.frst-page-open #frst-backdrop .frst-bd-layer.is-shown {\n  opacity: calc(var(--frst-bd-strength, 0.55) + 0.2);\n}\nhtml.frst-page-open #frst-backdrop::after {\n  background:\n    radial-gradient(90% 70% at 30% 45%, transparent, color-mix(in srgb, var(--frst-bg) 40%, transparent)),\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 30%, transparent), color-mix(in srgb, var(--frst-bg) 70%, transparent));\n}\n\n/* ---------- App chrome: toolbar and sidebar ---------- */\n\nhtml.frst-on ytmusic-app-layout,\nhtml.frst-on #layout,\nhtml.frst-on ytmusic-browse-response,\nhtml.frst-on ytmusic-section-list-renderer,\nhtml.frst-on ytmusic-search-page,\nhtml.frst-on ytmusic-tabbed-search-results-renderer {\n  background: transparent !important;\n}\n/* YouTube Music's own top shade is half a window tall and repeats down the page, a hard line at every\n   repeat. Its solid page colour used to cover those. */\nhtml.frst-on ytmusic-browse-response .background-gradient {\n  background: none !important;\n}\nhtml.frst-on #background.immersive-background {\n  opacity: 0.4;\n  /* Its own fade ends in the page colour, which Frost makes transparent, so without this it stops in a hard edge. */\n  -webkit-mask-image: linear-gradient(to bottom, #000 30%, transparent);\n  mask-image: linear-gradient(to bottom, #000 30%, transparent);\n}\n/* Frost's album backdrop already fills this role; two blurred covers on top of each other look torn. */\nhtml.frst-on.frst-backdrop #background.immersive-background {\n  display: none !important;\n}\n\nhtml.frst-on #nav-bar-background,\nhtml.frst-on ytmusic-tabs.stuck {\n  background: var(--frst-bar-fill) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  opacity: 1 !important;\n}\nhtml.frst-on ytmusic-tabs.stuck {\n  box-shadow: 0 0.5px 0 var(--frst-sep);\n}\nhtml.frst-on ytmusic-tabs .tab {\n  text-transform: none !important;\n  letter-spacing: 0 !important;\n  font-weight: 600 !important;\n}\nhtml.frst-on #nav-bar-divider {\n  border-color: var(--frst-sep) !important;\n  opacity: 1 !important;\n}\nhtml.frst-on #guide-wrapper,\nhtml.frst-on #mini-guide-background,\nhtml.frst-on #guide-content {\n  background: var(--frst-mat-side) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-color: var(--frst-sep) !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer #endpoint,\nhtml.frst-on ytmusic-guide-entry-renderer tp-yt-paper-item {\n  border-radius: 10px !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer[active] tp-yt-paper-item,\nhtml.frst-on ytmusic-guide-entry-renderer[active] #endpoint {\n  background: color-mix(in srgb, var(--frst-accent) 16%, transparent) !important;\n}\n/* The play disc on a sidebar playlist: keep its icon visible against the disc in both appearances. */\nhtml.frst-on ytmusic-guide-entry-renderer ytmusic-play-button-renderer {\n  --ytmusic-play-button-background-color: var(--frst-text) !important;\n  --ytmusic-play-button-active-background-color: var(--frst-text) !important;\n  --ytmusic-play-button-icon-color: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer ytmusic-play-button-renderer :is(yt-icon, .icon, svg) {\n  color: var(--frst-bg) !important;\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-search-box #input-box,\nhtml.frst-on ytmusic-search-box .search-box {\n  border-radius: 12px !important;\n}\n\n/* The sidebar's keyboard ring, in Frost's colour and with the entry's own corners. */\nhtml.frst-on tp-yt-paper-item.ytmusic-guide-entry-renderer:focus-visible::before {\n  border-color: var(--frst-accent) !important;\n  border-radius: 10px;\n}\n\n/* Menus, dialogs and dropdowns become glass sheets. */\nhtml.frst-on ytmusic-menu-popup-renderer,\nhtml.frst-on ytmusic-multi-page-menu-renderer,\nhtml.frst-on tp-yt-paper-dialog,\nhtml.frst-on ytmusic-search-suggestions-section {\n  background: var(--frst-mat-raised) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: var(--frst-radius) !important;\n  box-shadow: var(--frst-edge), 0 24px 60px -12px rgba(0, 0, 0, 0.6) !important;\n  overflow: hidden;\n}\nhtml.frst-on tp-yt-paper-listbox {\n  background: transparent !important;\n}\n/* Except the search box's: it is the suggestion dropdown's own surface, and see-through it lets the page show behind the list. */\nhtml.frst-on ytmusic-search-box tp-yt-paper-listbox,\nhtml.frst-on ytmusic-search-box #suggestion-list {\n  background: color-mix(in srgb, var(--frst-raised) 94%, transparent) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: 0 0 12px 12px !important;\n  overflow: hidden;\n}\nhtml.frst-on ytmusic-menu-navigation-item-renderer,\nhtml.frst-on ytmusic-menu-service-item-renderer,\nhtml.frst-on ytmusic-toggle-menu-service-item-renderer {\n  border-radius: 8px;\n  margin: 0 6px;\n}\n\n/* Accent on sliders, tabs and chips. */\nhtml.frst-on tp-yt-paper-slider {\n  --paper-slider-active-color: var(--frst-accent) !important;\n  --paper-slider-knob-color: var(--frst-accent) !important;\n  --paper-slider-knob-start-color: var(--frst-accent) !important;\n  --paper-slider-knob-start-border-color: var(--frst-accent) !important;\n  --paper-slider-pin-color: var(--frst-accent) !important;\n  --paper-slider-secondary-color: color-mix(in srgb, var(--frst-text) 26%, transparent) !important;\n  --paper-slider-container-color: color-mix(in srgb, var(--frst-text) 12%, transparent) !important;\n  --paper-progress-active-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-slider #primaryProgress {\n  background: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-slider .slider-knob-inner {\n  background: var(--frst-text) !important;\n  border-color: var(--frst-text) !important;\n}\nhtml.frst-on ytmusic-chip-cloud-chip-renderer a,\nhtml.frst-on ytmusic-chip-cloud-chip-renderer .gradient-box {\n  border-radius: 10px !important;\n}\n\n/* ---------- Cards and covers ---------- */\n\nhtml.frst-on ytmusic-two-row-item-renderer .image-wrapper,\nhtml.frst-on ytmusic-responsive-list-item-renderer ytmusic-thumbnail-renderer,\nhtml.frst-on ytmusic-player-queue-item .thumbnail,\nhtml.frst-on ytmusic-player-queue-item yt-img-shadow {\n  border-radius: 10px !important;\n  overflow: hidden;\n}\nhtml.frst-on ytmusic-two-row-item-renderer .image-wrapper {\n  position: relative;\n  box-shadow: 0 10px 28px -14px rgba(0, 0, 0, 0.8);\n  transform-style: preserve-3d;\n  will-change: transform;\n}\n/* Set by the tilt script on the hovered cover. */\nhtml.frst-on .frst-tilt {\n  transition: transform 140ms ease-out, box-shadow 200ms ease-out !important;\n  box-shadow: 0 22px 44px -18px var(--frst-glow), 0 8px 24px -12px rgba(0, 0, 0, 0.7) !important;\n}\nhtml.frst-on .frst-tilt::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: 3;\n  pointer-events: none;\n  border-radius: inherit;\n  background: radial-gradient(circle at var(--frst-gx, 50%) var(--frst-gy, 0%), rgba(255, 255, 255, 0.28), transparent 55%);\n  mix-blend-mode: soft-light;\n}\nhtml.frst-on .frst-untilt {\n  transition: transform 520ms var(--frst-ease), box-shadow 520ms var(--frst-ease) !important;\n}\n\n/* ---------- Bottom player bar: a floating glass dock ----------\n * Only YouTube Music's own elements are restyled; nothing is replaced, so every\n * control keeps its native behaviour. */\n\nhtml.frst-on #player-bar-background {\n  display: none !important;\n}\nhtml.frst-on ytmusic-player-bar {\n  left: 10px !important;\n  right: 10px !important;\n  bottom: 10px !important;\n  width: auto !important;\n  border-radius: 18px !important;\n  background: var(--frst-dock) !important;\n  -webkit-backdrop-filter: blur(40px) saturate(180%);\n  backdrop-filter: blur(40px) saturate(180%);\n  box-shadow: var(--frst-edge), 0 16px 40px -14px rgba(0, 0, 0, 0.7), 0 2px 6px rgba(0, 0, 0, 0.25) !important;\n}\nhtml.frst-on.frst-glass-off ytmusic-player-bar {\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n}\n/* Keep the last row of every page clear of the floating dock. */\nhtml.frst-on ytmusic-browse-response,\nhtml.frst-on ytmusic-search-page,\nhtml.frst-on ytmusic-library-landing-page {\n  padding-bottom: 24px !important;\n}\n\n/* Progress: a thin line inside the dock's top edge, clear of the rounded corners.\n * The slider draws its line 17px in from its own box, hence the uneven insets. */\nhtml.frst-on ytmusic-player-bar #progress-bar {\n  left: 1px !important;\n  right: 35px !important;\n  width: auto !important;\n  /* Native offset is -16.5px; this puts the line 6px inside the dock's top edge. */\n  transform: translateY(-10.5px) !important;\n  --paper-progress-height: 3px;\n  --paper-slider-height: 3px;\n  --paper-progress-container-color: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n  --paper-progress-secondary-color: color-mix(in srgb, var(--frst-text) 22%, transparent) !important;\n  --paper-slider-container-color: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n  --paper-slider-secondary-color: color-mix(in srgb, var(--frst-text) 22%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #progressContainer {\n  border-radius: 3px;\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #secondaryProgress {\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #primaryProgress {\n  background: var(--frst-accent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar .slider-knob-inner {\n  background: var(--frst-text) !important;\n  border-color: var(--frst-text) !important;\n  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);\n  opacity: 0;\n  transition: opacity 160ms ease;\n}\nhtml.frst-on ytmusic-player-bar:hover #progress-bar .slider-knob-inner,\nhtml.frst-on ytmusic-player-bar #progress-bar.dragging .slider-knob-inner,\nhtml.frst-on ytmusic-player-bar #progress-bar:focus-within .slider-knob-inner {\n  opacity: 1;\n}\n\n/* Transport and actions: quiet icons with a soft hover disc. */\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button) {\n  border-radius: 999px !important;\n  transition: background 160ms ease;\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button):hover {\n  background: color-mix(in srgb, var(--frst-text) 10%, transparent);\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button) yt-icon {\n  color: var(--frst-text2);\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button):hover yt-icon {\n  color: var(--frst-text);\n}\n\n/* Play / pause: a solid round button with the glyph at its natural size. */\nhtml.frst-on ytmusic-player-bar #play-pause-button {\n  width: 44px !important;\n  height: 44px !important;\n  padding: 0 !important;\n  margin: 0 8px !important;\n  border-radius: 50% !important;\n  background: var(--frst-text) !important;\n  box-shadow: 0 4px 14px -4px rgba(0, 0, 0, 0.6);\n  transition: transform 160ms var(--frst-ease);\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button #button {\n  width: 44px !important;\n  height: 44px !important;\n  padding: 0 !important;\n  display: grid !important;\n  place-items: center;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon span,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon div,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon svg {\n  width: 26px !important;\n  height: 26px !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon {\n  color: var(--frst-bg) !important;\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button svg,\nhtml.frst-on ytmusic-player-bar #play-pause-button path {\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button:hover {\n  transform: scale(1.05);\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button:active {\n  transform: scale(0.94);\n}\n\nhtml.frst-on ytmusic-player-bar .time-info {\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text2) !important;\n  font-size: 12px !important;\n}\nhtml.frst-on ytmusic-player-bar .thumbnail-image-wrapper {\n  border-radius: 8px !important;\n  overflow: hidden;\n  box-shadow: 0 0 0 0.5px var(--frst-sep);\n}\nhtml.frst-on ytmusic-player-bar .thumbnail-image-wrapper img {\n  border-radius: 8px !important;\n}\nhtml.frst-on ytmusic-player-bar .title {\n  font-weight: 600 !important;\n}\nhtml.frst-on ytmusic-player-bar .byline {\n  color: var(--frst-text2) !important;\n}\n\n/* Frost's own buttons in the bar: lyrics, mini player, Listening Room. */\n.frst-dock-btn {\n  all: unset;\n  box-sizing: border-box;\n  width: 40px;\n  height: 40px;\n  display: inline-grid;\n  place-items: center;\n  border-radius: 999px;\n  color: var(--frst-text2, #bbb);\n  cursor: pointer;\n  transition: background 160ms ease, color 160ms ease;\n}\n.frst-dock-btn:hover {\n  background: color-mix(in srgb, var(--frst-text, #fff) 10%, transparent);\n  color: var(--frst-text, #fff);\n}\n.frst-dock-btn:focus-visible,\n.frst-chip:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 2px;\n}\n.frst-dock-btn svg {\n  width: 22px;\n  height: 22px;\n}\nhtml:not(.frst-on) .frst-dock-btn,\nhtml:not(.frst-lyrics-on) .frst-lyrics-btn {\n  display: none;\n}\n\n/* The line being sung, floating just above the dock. */\n#frst-caption {\n  all: unset;\n  box-sizing: border-box;\n  position: fixed;\n  left: 50%;\n  bottom: calc(var(--frst-bar-h, 72px) + 22px);\n  z-index: 10;\n  transform: translateX(-50%);\n  width: max-content;\n  max-width: min(680px, calc(100vw - 48px));\n  padding: 10px 22px 11px;\n  border-radius: 23px;\n  /* The pill is narrower than its new line for a moment while it stretches. */\n  overflow: clip;\n  cursor: pointer;\n  font: 700 17px/1.3 var(--frst-voice, -apple-system, sans-serif);\n  letter-spacing: -0.012em;\n  text-align: center;\n  color: var(--frst-text);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 14px 34px -14px rgba(0, 0, 0, 0.6);\n}\n#frst-caption .frst-live {\n  display: grid;\n  justify-content: center;\n}\n#frst-caption .frst-sung {\n  width: max-content;\n  max-width: min(636px, calc(100vw - 92px));\n  text-wrap: balance;\n}\n#frst-caption:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n#frst-caption[hidden],\nhtml:not(.frst-on) #frst-caption,\nhtml.frst-page-open #frst-caption,\nhtml.frst-room-open #frst-caption {\n  display: none;\n}\n\n/* Up next, above the next button. */\n#frst-peek {\n  position: fixed;\n  z-index: 2147482000;\n  transform: translateX(-50%);\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  max-width: 280px;\n  padding: 8px 14px 8px 8px;\n  border-radius: 14px;\n  pointer-events: none;\n  font: 13px/1.3 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 18px 40px -16px rgba(0, 0, 0, 0.65);\n}\n#frst-peek[hidden],\nhtml:not(.frst-on) #frst-peek {\n  display: none;\n}\n#frst-peek img {\n  flex: none;\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  object-fit: cover;\n  background: var(--frst-raised);\n}\n.frst-peek-text {\n  display: grid;\n  min-width: 0;\n}\n.frst-peek-text > * {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.frst-peek-text small {\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--frst-accent);\n}\n.frst-peek-text span {\n  color: var(--frst-text2);\n}\n\n/* Shown in the bar while a sleep timer, a speed or a repeating section is on; click to cancel. */\n.frst-chip {\n  all: unset;\n  box-sizing: border-box;\n  height: 28px;\n  margin-right: 4px;\n  padding: 0 10px 0 8px;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  border-radius: 999px;\n  font: 600 12px/1 var(--frst-ui, Roboto, sans-serif);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n  color: var(--frst-accent, #9db4ff);\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 16%, transparent);\n  cursor: pointer;\n  transition: background 160ms ease;\n}\n.frst-chip[hidden] {\n  display: none;\n}\n.frst-chip:hover {\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 26%, transparent);\n}\n.frst-chip svg {\n  width: 15px;\n  height: 15px;\n}\n\n/* ---------- Full-screen player page ---------- */\n\nhtml.frst-on ytmusic-player-page {\n  background: transparent !important;\n  /* Clear the floating dock (72px + 10px gap + 10px air). */\n  bottom: 92px !important;\n}\n\n/* The cover: rounded and softly lit by its own colour. No reflection. */\nhtml.frst-on ytmusic-player-page ytmusic-player#player {\n  border-radius: 18px !important;\n  overflow: hidden !important;\n  background: color-mix(in srgb, var(--frst-surface) 70%, transparent) !important;\n  box-shadow:\n    0 0 0 0.5px rgba(255, 255, 255, 0.08),\n    0 30px 80px -36px var(--frst-glow),\n    0 24px 50px -24px rgba(0, 0, 0, 0.7) !important;\n  transition: box-shadow 600ms ease;\n}\nhtml.frst-on ytmusic-player-page #song-image img {\n  border-radius: 18px;\n}\n\n/* YouTube Music's switches (Autoplay in Up next, Settings). Its off track is\n   black at 40%, which vanishes on dark themes and leaves a lone white knob. */\nhtml.frst-on tp-yt-paper-toggle-button {\n  --paper-toggle-button-unchecked-bar-color: color-mix(in srgb, var(--frst-text) 28%, transparent) !important;\n  --paper-toggle-button-unchecked-button-color: #fff !important;\n  --paper-toggle-button-unchecked-ink-color: var(--frst-text2) !important;\n  --paper-toggle-button-checked-bar-color: var(--frst-accent) !important;\n  --paper-toggle-button-checked-button-color: #fff !important;\n  --paper-toggle-button-checked-ink-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-toggle-button :is(#toggleBar, .toggle-bar) {\n  opacity: 1 !important;\n  background-color: color-mix(in srgb, var(--frst-text) 28%, transparent) !important;\n  box-shadow: inset 0 0 0 0.5px var(--frst-sep);\n}\nhtml.frst-on tp-yt-paper-toggle-button[checked] :is(#toggleBar, .toggle-bar) {\n  background-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-toggle-button :is(#toggleButton, .toggle-button) {\n  background-color: #fff !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45) !important;\n}\n\n/* Song / Video switch: a glass segmented control. */\nhtml.frst-on ytmusic-av-toggle .av-toggle {\n  background: color-mix(in srgb, var(--frst-text) 8%, transparent) !important;\n  box-shadow: var(--frst-edge);\n  border-radius: 10px !important;\n  padding: 2px !important;\n}\nhtml.frst-on ytmusic-av-toggle button {\n  border-radius: 8px !important;\n  font-weight: 600 !important;\n  background: transparent !important;\n  color: var(--frst-text2) !important;\n}\nhtml.frst-on ytmusic-av-toggle button[aria-pressed='true'] {\n  background: color-mix(in srgb, var(--frst-text) 16%, transparent) !important;\n  color: var(--frst-text) !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);\n}\n\n/* Right column: one glass card holding the tabs and their content. */\nhtml.frst-on ytmusic-player-page #side-panel {\n  background: var(--frst-mat) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: 20px !important;\n  box-shadow: var(--frst-edge), 0 24px 60px -30px rgba(0, 0, 0, 0.7) !important;\n  overflow: hidden;\n  padding: 0 8px 8px !important;\n  box-sizing: border-box;\n  margin-bottom: 12px !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tabs {\n  margin: 10px 4px 6px;\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--frst-text) 7%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tabs #selectionBar {\n  display: none !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab {\n  height: calc(100% - 6px) !important;\n  margin: 3px;\n  border-radius: 8px;\n  text-transform: none !important;\n  letter-spacing: 0 !important;\n  font-weight: 600 !important;\n  color: var(--frst-text2) !important;\n  transition: background 200ms ease, color 200ms ease;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab .tab-content {\n  text-transform: none !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab.iron-selected {\n  color: var(--frst-text) !important;\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab[disabled] {\n  opacity: 0.4;\n}\n\n/* Queue rows, with \"Playing from\" above them on the same left and right edges. */\nhtml.frst-on ytmusic-player-page ytmusic-queue-header-renderer {\n  padding-inline: 8px !important;\n  box-sizing: border-box;\n}\nhtml.frst-on ytmusic-player-queue-item {\n  border-radius: 10px;\n  transition: background 160ms ease;\n}\nhtml.frst-on ytmusic-player-queue-item:hover {\n  background: color-mix(in srgb, var(--frst-text) 7%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-queue-item[selected] {\n  background: color-mix(in srgb, var(--frst-accent) 16%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-queue-item .song-title {\n  font-weight: 600 !important;\n}\nhtml.frst-on ytmusic-player-queue-item .duration {\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text3) !important;\n}\n\n/* Lyrics: readable lines with room to breathe, fading out at the panel edges. */\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer {\n  padding: 8px 20px 40px !important;\n  box-sizing: border-box;\n}\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer .description {\n  font-size: 19px !important;\n  line-height: 1.75 !important;\n  font-weight: 600 !important;\n  color: var(--frst-text) !important;\n  letter-spacing: -0.005em;\n  white-space: pre-wrap;\n}\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer .footer {\n  color: var(--frst-text3) !important;\n  font-size: 12px !important;\n}\nhtml.frst-on ytmusic-player-page #tab-renderer {\n  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 14px, #000 calc(100% - 28px), transparent);\n  mask-image: linear-gradient(to bottom, transparent, #000 14px, #000 calc(100% - 28px), transparent);\n}\n\n/* Frost's synced lyrics standing in for YouTube Music's own in the Lyrics tab. */\nhtml.frst-on .frst-lyrics-host {\n  position: relative !important;\n  overflow: hidden !important;\n  min-height: 320px;\n}\nhtml.frst-on .frst-lyrics-host > :not(.frst-lyrics) {\n  display: none !important;\n}\nhtml.frst-on .frst-lyrics-host > .frst-lyrics {\n  position: absolute;\n  inset: 0;\n  --frst-ly-base: 30px;\n  padding-inline: 20px;\n}\n\n/* ---------- Synced lyrics (Lyrics tab and Listening Room) ---------- */\n\n.frst-lyrics {\n  --frst-ly-base: clamp(24px, 2.6vw, 40px);\n  --frst-ly-size: calc(var(--frst-ly-base) * var(--frst-ly-scale, 1));\n  position: relative;\n  box-sizing: border-box;\n  height: 100%;\n  color: var(--frst-text, #fff);\n  font-family: var(--frst-voice, -apple-system, sans-serif);\n}\nhtml.frst-ly-size-small {\n  --frst-ly-scale: 0.78;\n}\nhtml.frst-ly-size-large {\n  --frst-ly-scale: 1.25;\n}\n.frst-ly-scroll {\n  /* Line offsets are measured from here when scrolling the sung line into place. */\n  position: relative;\n  height: 100%;\n  /* Room for the lit background to stick out past the words on both sides. */\n  margin-inline: calc(var(--frst-ly-size) * -0.35);\n  padding-inline: calc(var(--frst-ly-size) * 0.35);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  scrollbar-width: none;\n  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 78%, transparent);\n  mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 78%, transparent);\n}\n.frst-ly-scroll::-webkit-scrollbar {\n  display: none;\n}\n.frst-ly-pad {\n  height: 36%;\n}\n.frst-ly-line {\n  all: unset;\n  box-sizing: border-box;\n  display: block;\n  width: calc(100% + 0.7em);\n  margin: 0 -0.35em 0.34em;\n  padding: 0.12em 0.35em;\n  border-radius: 0.3em;\n  font-size: var(--frst-ly-size);\n  font-weight: 780;\n  line-height: 1.2;\n  letter-spacing: -0.024em;\n  overflow-wrap: anywhere;\n  color: inherit;\n  filter: blur(calc(var(--frst-ly-d, 0) * 0.5px));\n  transform: scale(0.955);\n  transform-origin: left center;\n  cursor: pointer;\n  transition: filter 520ms ease, transform 760ms var(--frst-pop, ease), background 160ms ease;\n}\n.frst-ly-line > span {\n  display: block;\n}\n/* The words carry their own brightness, so the ones already sung can be lit while the rest of the line waits. */\n.frst-ly-line > .frst-sung {\n  /* As wide as its words, so the light sits behind them. */\n  width: fit-content;\n  max-width: 100%;\n  opacity: 0.34;\n  text-wrap: pretty;\n  transition: opacity 620ms ease;\n}\n.frst-ly-line.is-past > .frst-sung {\n  opacity: 0.22;\n}\n.frst-ly-line.is-active > .frst-sung {\n  opacity: 1;\n  transition: none;\n}\n/* Latin letters and the translation, under the line they belong to. */\n.frst-ly-sub {\n  margin-top: 0.16em;\n  font-size: 0.5em;\n  font-weight: 600;\n  line-height: 1.3;\n  letter-spacing: -0.005em;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n  opacity: 0.5;\n  transition: opacity 520ms ease;\n}\n.frst-ly-line.is-active .frst-ly-sub {\n  opacity: 1;\n}\n.frst-ly-line.is-active .is-roman {\n  color: var(--frst-text, #fff);\n}\nhtml.frst-type-editorial .frst-ly-line {\n  font-weight: 580;\n  letter-spacing: -0.012em;\n}\n.frst-ly-line.is-active {\n  filter: none;\n  transform: none;\n}\n.frst-ly-line:hover {\n  filter: none;\n  background: color-mix(in srgb, var(--frst-text, #fff) 7%, transparent);\n}\n.frst-ly-line:not(.is-active):hover > .frst-sung {\n  opacity: 0.8;\n}\n.frst-ly-line:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 0;\n}\n.frst-lyrics.is-browsing .frst-ly-line {\n  filter: none;\n}\n.frst-ly-line.is-gap .frst-dots {\n  padding: 0.24em 0.1em;\n}\n.frst-ly-line.is-plain {\n  cursor: text;\n  user-select: text;\n  opacity: 0.92;\n  filter: none;\n  transform: none;\n  font-size: calc(var(--frst-ly-size) * 0.82);\n  font-weight: 600;\n  margin-bottom: 0.15em;\n}\n.frst-ly-line.is-plain:hover {\n  background: none;\n}\n.frst-ly-line.is-plain.is-gap {\n  height: 0.8em;\n}\n.frst-ly-credit {\n  margin: 2em 0 0;\n  font: 500 12px/1.4 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n}\n.frst-ly-note {\n  height: 100%;\n  display: grid;\n  place-content: center;\n  justify-items: center;\n  gap: 14px;\n  text-align: center;\n  font: 600 16px/1.4 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n}\n.frst-ly-note p {\n  margin: 0;\n}\n.frst-ly-retry {\n  all: unset;\n  padding: 7px 16px;\n  border-radius: 999px;\n  cursor: pointer;\n  font-size: 13px;\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-text, #fff) 12%, transparent);\n}\n.frst-ly-retry:hover {\n  background: color-mix(in srgb, var(--frst-text, #fff) 18%, transparent);\n}\n.frst-ly-skeleton {\n  height: calc(var(--frst-ly-size) * 0.8);\n  margin: 0 0 calc(var(--frst-ly-size) * 0.55);\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--frst-text, #fff) 9%, transparent);\n}\n.frst-lyrics[data-kind='loading'] .frst-ly-scroll {\n  padding-top: 18%;\n}\n/* Reading and timing options: out of the way until you reach for them. */\n.frst-ly-tools {\n  position: absolute;\n  right: 12px;\n  bottom: 12px;\n  display: flex;\n  gap: 6px;\n  opacity: 0;\n  transition: opacity 200ms ease;\n}\n.frst-lyrics:hover .frst-ly-tools,\n.frst-ly-tools:focus-within {\n  opacity: 1;\n}\n.frst-ly-tool,\n#frst-room .frst-ly-tool {\n  all: unset;\n  box-sizing: border-box;\n  min-width: 32px;\n  height: 32px;\n  padding: 0 9px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  border-radius: 999px;\n  cursor: pointer;\n  font: 650 13px/1 var(--frst-ui, -apple-system, sans-serif);\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text, #fff);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 8px 20px -10px rgba(0, 0, 0, 0.5);\n}\n.frst-ly-tool svg {\n  width: 17px;\n  height: 17px;\n}\n.frst-ly-tool:hover {\n  background: var(--frst-raised);\n}\n.frst-ly-tool[aria-pressed='true'],\n#frst-room .frst-ly-tool[aria-pressed='true'] {\n  color: var(--frst-on-accent);\n  background: var(--frst-accent);\n}\n.frst-ly-tool:disabled {\n  cursor: default;\n  color: var(--frst-text2);\n}\n.frst-ly-tool:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n.frst-ly-nudge {\n  display: inline-flex;\n  border-radius: 999px;\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 8px 20px -10px rgba(0, 0, 0, 0.5);\n}\n.frst-ly-nudge .frst-ly-tool,\n#frst-room .frst-ly-nudge .frst-ly-tool {\n  background: none;\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n  box-shadow: none;\n}\n.frst-ly-nudge .frst-ly-tool:not(:disabled):hover {\n  background: color-mix(in srgb, var(--frst-text) 12%, transparent);\n}\n.frst-ly-tool.is-value {\n  min-width: 62px;\n}\n\n/* ---------- Optional tidy-ups ---------- */\n\nhtml.frst-hide-upsell ytmusic-guide-entry-renderer:has(a[href*='music_premium']),\nhtml.frst-hide-upsell ytmusic-guide-entry-renderer:has(a[href*='SPunlimited']),\nhtml.frst-hide-upsell ytmusic-pivot-bar-item-renderer[tab-id='SPunlimited'],\nhtml.frst-hide-upsell ytmusic-mealbar-promo-renderer {\n  display: none !important;\n}\n\n/* ---------- Motion ---------- */\n\n@media (prefers-reduced-motion: no-preference) {\n  html.frst-motion ytmusic-browse-response #contents > ytmusic-section-list-renderer {\n    animation: frst-fade 360ms ease both;\n  }\n  html.frst-motion ytmusic-player-page #side-panel {\n    animation: frst-fade 420ms ease both;\n  }\n  html.frst-motion.frst-covers-flat ytmusic-two-row-item-renderer .image-wrapper {\n    transition: transform 260ms var(--frst-ease), box-shadow 260ms ease;\n  }\n  html.frst-motion.frst-covers-flat ytmusic-two-row-item-renderer:hover .image-wrapper {\n    transform: translateY(-3px);\n    box-shadow: 0 16px 32px -16px var(--frst-glow);\n  }\n}\n@keyframes frst-fade {\n  from {\n    opacity: 0;\n  }\n  to {\n    opacity: 1;\n  }\n}\n\n/* ---------- Listening Room ---------- */\n\n#frst-room {\n  /* What the covers leave for the sung line and the controls. */\n  --frst-deck-h: 148px;\n  --frst-line-h: 92px;\n  --frst-cover: min(calc(100vh - var(--frst-deck-h) - var(--frst-line-h) - 150px), 38vw, 580px);\n  position: fixed;\n  inset: 0;\n  z-index: 2147483000;\n  color: var(--frst-text, #fff);\n  font-family: var(--frst-voice, -apple-system, sans-serif);\n  background: var(--frst-bg, #111);\n  overflow: hidden;\n  opacity: 0;\n  /* While it fades out, clicks already belong to the page behind it. */\n  pointer-events: none;\n  transition: opacity 380ms var(--frst-ease, ease);\n  -webkit-font-smoothing: antialiased;\n}\n#frst-room[hidden] {\n  display: none;\n}\n#frst-room.is-open {\n  opacity: 1;\n  pointer-events: auto;\n}\n/* Only covers and colour behind it here, so the glass can be thinner than it is over a page of words. */\nhtml.frst-glass-regular #frst-room {\n  --frst-deck-mat: color-mix(in srgb, var(--frst-surface) 42%, transparent);\n}\n/* No weight of its own, so each button's own look wins over it. */\n:where(#frst-room) button {\n  font: inherit;\n  color: inherit;\n}\n#frst-room :focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 3px;\n}\n#frst-room:focus,\n#frst-room:focus-visible {\n  outline: none;\n}\n.frst-room-bg {\n  position: absolute;\n  inset: 0;\n  overflow: hidden;\n}\n.frst-room-bg .frst-bd-layer.is-shown {\n  opacity: 0.85;\n}\n.frst-room-shade {\n  position: absolute;\n  inset: 0;\n  background:\n    radial-gradient(70% 60% at 50% 38%, transparent, color-mix(in srgb, var(--frst-bg) 70%, transparent)),\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 20%, transparent), color-mix(in srgb, var(--frst-bg) 75%, transparent));\n}\n.frst-room-top {\n  position: absolute;\n  top: 20px;\n  left: 24px;\n  right: 24px;\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  z-index: 3;\n}\n.frst-key.is-round {\n  width: 36px;\n  height: 36px;\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge);\n}\n.frst-key.is-round > svg {\n  width: 18px;\n  height: 18px;\n}\n.frst-key.is-round:last-child {\n  margin-left: auto;\n}\n.frst-key.is-round:last-child > svg {\n  width: 22px;\n  height: 22px;\n}\n.frst-room-label {\n  font-weight: 600;\n  font-size: 13px;\n  letter-spacing: 0;\n}\n.frst-stage {\n  position: absolute;\n  top: 64px;\n  left: 0;\n  right: 0;\n  bottom: calc(var(--frst-deck-h) + var(--frst-line-h) + 44px);\n  display: grid;\n  place-items: center;\n  perspective: 1600px;\n  z-index: 2;\n}\n.frst-stage > * {\n  grid-area: 1 / 1;\n}\n.frst-flow {\n  position: relative;\n  width: var(--frst-cover);\n  height: var(--frst-cover);\n  transform-style: preserve-3d;\n  transform: scale(0.94);\n  transition: transform 700ms var(--frst-ease);\n}\n#frst-room.is-open .frst-flow {\n  transform: none;\n}\n#frst-room[data-covers='vinyl'] .frst-flow {\n  margin-right: calc(var(--frst-cover) * 0.32);\n}\n.frst-cover {\n  all: unset;\n  position: absolute;\n  inset: 0;\n  cursor: pointer;\n  transform-style: preserve-3d;\n  transition: transform 700ms var(--frst-ease), filter 700ms ease, opacity 500ms ease;\n  filter: brightness(calc(1 - var(--frst-dim, 0)));\n}\n/* On its way in or out at the end of the row. */\n.frst-cover.is-away {\n  opacity: 0;\n}\n.frst-cover:not(.is-current):hover {\n  filter: brightness(1);\n}\n.frst-sleeve {\n  position: relative;\n  display: block;\n  width: 100%;\n  height: 100%;\n  border-radius: 18px;\n  overflow: hidden;\n  background: var(--frst-raised);\n  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 30px 60px -24px rgba(0, 0, 0, 0.8);\n  -webkit-box-reflect: below 14px linear-gradient(transparent 78%, rgba(255, 255, 255, 0.15));\n  transition: transform 220ms ease-out, box-shadow 600ms ease;\n  z-index: 1;\n}\n/* Fainter where the words sit on it. */\n#frst-room.has-line:not(.is-lyrics) .frst-sleeve {\n  -webkit-box-reflect: below 14px linear-gradient(transparent 82%, rgba(255, 255, 255, 0.07));\n}\n.frst-cover.is-current .frst-sleeve {\n  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 50px 110px -30px var(--frst-glow), 0 40px 70px -30px rgba(0, 0, 0, 0.85);\n}\n.frst-sleeve::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  background: radial-gradient(circle at var(--frst-gx, 30%) var(--frst-gy, 0%), rgba(255, 255, 255, 0.24), transparent 55%);\n  mix-blend-mode: soft-light;\n}\n.frst-sleeve img {\n  display: block;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.frst-disc {\n  position: absolute;\n  inset: 3%;\n  border-radius: 50%;\n  z-index: 0;\n  transform: translateX(0);\n  transition: transform 1100ms var(--frst-ease) 200ms;\n}\n#frst-room.is-open .frst-disc {\n  transform: translateX(34%);\n}\n.frst-disc-spin {\n  position: absolute;\n  inset: 0;\n  border-radius: 50%;\n  background:\n    radial-gradient(circle, transparent 0 18%, rgba(0, 0, 0, 0) 18.5%),\n    repeating-radial-gradient(circle, #121214 0 1.2px, #1d1d21 1.6px 2.6px),\n    #111;\n  box-shadow: 0 20px 50px -20px rgba(0, 0, 0, 0.9), inset 0 0 0 1px rgba(255, 255, 255, 0.05);\n}\n.frst-disc-spin::before {\n  /* Label: the cover art, so the turning shows. */\n  content: '';\n  position: absolute;\n  inset: 32%;\n  border-radius: 50%;\n  background: var(--frst-label, var(--frst-accent)) center / cover;\n  box-shadow: 0 0 0 3px #0c0c0e;\n}\n.frst-disc-spin::after {\n  /* Spindle hole and a fixed sheen. */\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: 50%;\n  background:\n    radial-gradient(circle, #0c0c0e 0 1.6%, transparent 1.8%),\n    conic-gradient(from 30deg, transparent 0 8%, rgba(255, 255, 255, 0.08) 12%, transparent 18% 58%, rgba(255, 255, 255, 0.06) 62%, transparent 68%);\n}\n/* The line being sung, between the covers and the controls. */\n.frst-room-line {\n  all: unset;\n  position: absolute;\n  left: 50%;\n  bottom: calc(var(--frst-deck-h) + 40px);\n  z-index: 3;\n  width: min(1040px, calc(100vw - 64px));\n  /* As --frst-line-h outside lyrics mode, and unchanged in it: the last line is still leaving then. */\n  height: 92px;\n  transform: translateX(-50%);\n  display: grid;\n  align-items: center;\n  justify-items: center;\n  text-align: center;\n  cursor: pointer;\n  font-size: clamp(24px, 2.5vw, 38px);\n  font-weight: 780;\n  line-height: 1.14;\n  letter-spacing: -0.026em;\n}\nhtml.frst-type-editorial .frst-room-line {\n  font-weight: 580;\n  letter-spacing: -0.012em;\n}\n.frst-room-line .frst-sung {\n  text-wrap: balance;\n}\n#frst-room:not(.has-line) .frst-room-line,\n#frst-room.is-lyrics .frst-room-line {\n  pointer-events: none;\n}\n\n.frst-room-dock {\n  position: absolute;\n  left: 50%;\n  bottom: 26px;\n  transform: translate(-50%, 20px);\n  width: min(1060px, calc(100vw - 48px));\n  container-type: inline-size;\n  z-index: 3;\n  opacity: 0;\n  transition: transform 700ms var(--frst-ease) 80ms, opacity 500ms ease 80ms;\n}\n#frst-room.is-open .frst-room-dock {\n  transform: translate(-50%, 0);\n  opacity: 1;\n}\n.frst-deck {\n  position: relative;\n  box-sizing: border-box;\n  min-height: var(--frst-deck-h);\n  padding: 18px 28px 14px;\n  display: grid;\n  grid-template: 'seek seek seek' auto 'now keys tools' 1fr / minmax(0, 1fr) auto minmax(0, 1fr);\n  align-items: center;\n  gap: 6px 30px;\n  border-radius: 36px;\n  /* A breath of the song's colour along the top edge, as glass picks up what's above it. */\n  background: radial-gradient(75% 150% at 50% -75%, color-mix(in srgb, var(--frst-accent) 34%, transparent), transparent 72%), var(--frst-deck-mat, var(--frst-mat));\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), inset 0 1px 0 color-mix(in srgb, #fff 16%, transparent), 0 44px 90px -40px rgba(0, 0, 0, 0.85), 0 14px 34px -20px rgba(0, 0, 0, 0.55);\n  transition: background-color 600ms ease, box-shadow 600ms ease;\n}\n.frst-deck-now {\n  grid-area: now;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.frst-deck-words {\n  min-width: 0;\n}\n.frst-deck-title,\n.frst-deck-sub {\n  margin: 0;\n  position: relative;\n  overflow: hidden;\n  white-space: nowrap;\n}\n.frst-deck-title > span,\n.frst-deck-sub > span {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n/* The words on their way out leave no gap behind. */\n.frst-deck-title > [aria-hidden],\n.frst-deck-sub > [aria-hidden] {\n  position: absolute;\n  inset: 0;\n}\n.frst-deck-title {\n  font-family: var(--frst-voice);\n  font-size: 23px;\n  font-weight: 780;\n  letter-spacing: -0.028em;\n  line-height: 1.22;\n}\nhtml.frst-type-editorial .frst-deck-title {\n  font-style: italic;\n  font-weight: 560;\n  letter-spacing: -0.012em;\n}\n.frst-deck-sub {\n  margin-top: 1px;\n  font-size: 14px;\n  font-weight: 500;\n  line-height: 1.35;\n  color: var(--frst-text2);\n}\n.frst-deck-keys {\n  grid-area: keys;\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.frst-deck-tools {\n  grid-area: tools;\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 4px;\n}\n.frst-deck > .frst-seek {\n  grid-area: seek;\n}\n/* A and B with the stretch between them: a dot runs it while a section repeats. */\n.frst-key.is-section {\n  width: 66px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  font-size: 13px;\n  font-weight: 800;\n  line-height: 1;\n}\n.frst-key.is-section b {\n  font-weight: inherit;\n}\n.frst-ab {\n  position: relative;\n  width: 15px;\n  height: 2px;\n  border-radius: 2px;\n  background: color-mix(in srgb, currentColor 45%, transparent);\n}\n.frst-ab i {\n  position: absolute;\n  left: 0;\n  top: -1.5px;\n  width: 5px;\n  height: 5px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.frst-key.is-section.is-waiting b:last-child {\n  opacity: 0.4;\n}\n.frst-key.is-speed {\n  width: 56px;\n  font-size: 14px;\n  font-weight: 750;\n  letter-spacing: -0.02em;\n  font-variant-numeric: tabular-nums;\n}\n.frst-roll {\n  position: relative;\n  display: block;\n}\n.frst-roll > span {\n  display: block;\n}\n.frst-roll > [aria-hidden] {\n  position: absolute;\n  inset: 0;\n}\n@media (prefers-reduced-motion: no-preference) {\n  /* A title longer than its place glides along to its end, waits, and comes back. */\n  .frst-deck-title.is-long {\n    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);\n    mask-image: linear-gradient(90deg, #000 calc(100% - 26px), transparent);\n  }\n  .frst-deck-title.is-long > span:last-child {\n    width: max-content;\n    overflow: visible;\n    padding-right: 26px;\n    animation: frst-glide var(--glide, 8s) ease-in-out 2.5s infinite alternate;\n  }\n  .frst-key.is-section[aria-pressed='true']:not(.is-waiting) .frst-ab i {\n    animation: frst-run 1.5s cubic-bezier(0.5, 0, 0.5, 1) infinite;\n  }\n  .frst-key.is-section.is-waiting .frst-ab i,\n  .frst-key.is-section.is-waiting b:last-child {\n    animation: frst-wait 900ms ease-in-out infinite alternate;\n  }\n}\n@keyframes frst-glide {\n  0%,\n  18% {\n    transform: none;\n  }\n  82%,\n  100% {\n    transform: translateX(calc(var(--over, 0px) - 26px));\n  }\n}\n@keyframes frst-run {\n  0% {\n    transform: none;\n    opacity: 0;\n  }\n  15%,\n  85% {\n    opacity: 1;\n  }\n  100% {\n    transform: translateX(10px);\n    opacity: 0;\n  }\n}\n@keyframes frst-wait {\n  from {\n    opacity: 0.25;\n  }\n  to {\n    opacity: 1;\n  }\n}\n/* Less room, with the list open or a small window: the words get a row to themselves. */\n@container (max-width: 820px) {\n  .frst-deck {\n    grid-template: 'seek seek' auto 'now now' auto 'keys tools' auto / auto minmax(0, 1fr);\n    gap: 6px 16px;\n    padding: 16px 22px 12px;\n  }\n}\n@container (max-width: 520px) {\n  .frst-deck {\n    grid-template: 'seek' auto 'now' auto 'keys' auto 'tools' auto / minmax(0, 1fr);\n  }\n  .frst-deck-keys,\n  .frst-deck-tools {\n    justify-content: center;\n  }\n}\n\n/* Visualizer: bars rising from the floor, behind the cover. */\n.frst-viz {\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: calc(var(--frst-deck-h) + 34px);\n  width: 100%;\n  height: 34vh;\n  z-index: 1;\n  opacity: 0.55;\n  pointer-events: none;\n  -webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);\n  mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);\n}\n.frst-viz[hidden] {\n  display: none;\n}\n\n/* Lyrics mode: the cover on the left, the words on the right. */\n#frst-room .frst-stage > .frst-lyrics {\n  display: none;\n}\n#frst-room.is-lyrics {\n  --frst-line-h: 0px;\n  --frst-cover: min(calc(100vh - 340px), 32vw, 540px);\n}\n#frst-room.is-lyrics .frst-stage {\n  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);\n  column-gap: clamp(24px, 4vw, 72px);\n  grid-template-rows: minmax(0, 1fr);\n  padding: 0 clamp(24px, 6vw, 110px);\n  place-items: center stretch;\n}\n#frst-room.is-lyrics .frst-stage > .frst-flow {\n  grid-area: 1 / 1;\n  justify-self: end;\n  margin-right: 0;\n}\n#frst-room.is-lyrics .frst-stage > .frst-lyrics {\n  --frst-ly-base: clamp(32px, 3.5vw, 58px);\n  display: block;\n  grid-area: 1 / 2;\n  align-self: stretch;\n  max-width: 820px;\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .frst-lyrics[data-kind='loading'] .frst-ly-skeleton {\n    animation: frst-pulse 1.4s ease-in-out infinite alternate;\n  }\n  #frst-room.is-playing .frst-disc-spin {\n    animation: frst-spin 1.8s linear infinite;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  #frst-room,\n  #frst-room * {\n    transition: none !important;\n  }\n}\n@media (prefers-reduced-motion: no-preference) {\n  #frst-peek:not([hidden]) {\n    animation: frst-fade 160ms ease both;\n  }\n}\n@keyframes frst-pulse {\n  from {\n    opacity: 0.35;\n  }\n  to {\n    opacity: 1;\n  }\n}\n@keyframes frst-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n@keyframes frst-drift {\n  from {\n    transform: scale(1) translate(0, 0);\n  }\n  to {\n    transform: scale(1.12) translate(-3%, 2%);\n  }\n}\n@media (max-width: 760px) {\n  /* Too narrow for side by side: the words take the stage. */\n  #frst-room.is-lyrics .frst-stage {\n    grid-template-columns: minmax(0, 1fr);\n  }\n  #frst-room.is-lyrics .frst-stage > .frst-flow {\n    display: none;\n  }\n  #frst-room.is-lyrics .frst-stage > .frst-lyrics {\n    grid-area: 1 / 1;\n  }\n}\n\n/* ---------- Listening Room: up next, and the quiet after you stop moving ---------- */\n\n.frst-room-queue {\n  position: absolute;\n  top: 74px;\n  right: 24px;\n  bottom: 28px;\n  width: min(340px, calc(100vw - 48px));\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  border-radius: 24px;\n  overflow: hidden;\n  background: var(--frst-mat);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 30px 80px -30px rgba(0, 0, 0, 0.8);\n  z-index: 4;\n  opacity: 0;\n  visibility: hidden;\n  transform: translateX(24px);\n  transition: opacity 260ms ease, transform 420ms var(--frst-ease), visibility 0s 420ms;\n}\n#frst-room.is-queue .frst-room-queue {\n  opacity: 1;\n  visibility: visible;\n  transform: none;\n  transition: opacity 260ms ease, transform 420ms var(--frst-ease);\n}\n.frst-room-queue header {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 18px 20px 10px;\n  font-size: 12px;\n  color: var(--frst-text2);\n}\n.frst-room-queue h3 {\n  margin: 0;\n  font: 700 17px/1.2 var(--frst-display);\n  letter-spacing: -0.01em;\n  color: var(--frst-text);\n}\n.frst-room-rows {\n  overflow-y: auto;\n  padding: 0 8px 12px;\n  scrollbar-width: thin;\n  scrollbar-color: color-mix(in srgb, var(--frst-text) 22%, transparent) transparent;\n}\n#frst-room .frst-room-rows button {\n  all: unset;\n  box-sizing: border-box;\n  width: 100%;\n  display: grid;\n  grid-template-columns: 44px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  padding: 7px 12px 7px 8px;\n  border-radius: 12px;\n  cursor: pointer;\n  font: 14px/1.3 var(--frst-ui);\n}\n#frst-room .frst-room-rows button:hover {\n  background: color-mix(in srgb, var(--frst-text) 9%, transparent);\n}\n#frst-room .frst-room-rows button:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: -2px;\n}\n.frst-room-rows img {\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  object-fit: cover;\n  background: var(--frst-raised);\n}\n.frst-room-rows .frst-time {\n  min-width: 0;\n}\n.frst-room-line {\n  transition: left 520ms var(--frst-ease), width 520ms var(--frst-ease), transform 700ms var(--frst-ease);\n}\n/* Wide enough for both: the row of covers moves over instead of sitting under the list. */\n@media (min-width: 1100px) {\n  .frst-stage,\n  .frst-room-dock {\n    transition: right 520ms var(--frst-ease), left 520ms var(--frst-ease), transform 700ms var(--frst-ease) 80ms, opacity 500ms ease 80ms;\n  }\n  #frst-room.is-queue .frst-stage {\n    right: 372px;\n  }\n  #frst-room.is-queue :is(.frst-room-dock, .frst-room-line) {\n    left: calc(50% - 186px);\n    width: min(1060px, calc(100vw - 420px));\n  }\n}\n\n#frst-room.is-idle {\n  cursor: none;\n}\n.frst-room-top,\n.frst-deck-keys,\n.frst-deck-tools,\n.frst-deck .is-like,\n.frst-deck .frst-seek {\n  transition: opacity 600ms ease;\n}\n#frst-room.is-idle :is(.frst-room-top, .frst-deck-keys, .frst-deck-tools, .is-like, .frst-ly-tools) {\n  opacity: 0;\n}\n#frst-room.is-idle .frst-seek {\n  opacity: 0.6;\n}\n/* Only the name of the song and its line are left, as if on the glass of the screen itself. */\n#frst-room.is-idle .frst-deck {\n  background: transparent;\n  box-shadow: none;\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n}\n#frst-room.is-idle:not(.is-lyrics) .frst-flow {\n  transform: translateY(6px) scale(1.03);\n}\n#frst-room.is-idle .frst-room-line {\n  transform: translate(-50%, 14px);\n}\n\n/* ---------- A repeating section, drawn on the dock's progress line ---------- */\n\n.frst-loop-marks {\n  position: absolute;\n  /* The same line YouTube Music's slider draws, once Frost has moved it. */\n  left: 18px;\n  right: 18px;\n  top: 6px;\n  height: 3px;\n  pointer-events: none;\n}\n.frst-loop-marks[hidden],\nhtml:not(.frst-on) .frst-loop-marks {\n  display: none;\n}\n.frst-loop-marks i {\n  position: absolute;\n  top: -3px;\n  height: 9px;\n  left: calc(var(--from) * 100%);\n  width: calc((var(--to) - var(--from)) * 100%);\n  min-width: 2px;\n  box-sizing: border-box;\n  border-radius: 3px;\n  border-inline: 2px solid var(--frst-text);\n  background: color-mix(in srgb, var(--frst-text) 28%, transparent);\n}\n.frst-loop-marks.is-open i {\n  border-right: 0;\n  border-radius: 1px;\n}\n\n/* ---------- HUD: what a key press just did ---------- */\n\n#frst-hud {\n  position: fixed;\n  top: 84px;\n  left: 50%;\n  z-index: 2147483600;\n  transform: translateX(-50%);\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  max-width: calc(100vw - 48px);\n  min-height: 44px;\n  box-sizing: border-box;\n  padding: 8px 18px 8px 14px;\n  border-radius: 999px;\n  font: 600 14px/1.3 var(--frst-ui, -apple-system, sans-serif);\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text, #fff);\n  background: var(--frst-mat-raised, #2a2d38);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 20px 50px -18px rgba(0, 0, 0, 0.7);\n}\n#frst-hud[hidden] {\n  display: none;\n}\n#frst-hud svg {\n  flex: none;\n  width: 20px;\n  height: 20px;\n  color: var(--frst-accent, #9db4ff);\n}\n.frst-hud-meter {\n  width: 96px;\n  height: 5px;\n  border-radius: 5px;\n  overflow: hidden;\n  background: color-mix(in srgb, var(--frst-text) 18%, transparent);\n}\n.frst-hud-meter i {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: var(--frst-text);\n  transform-origin: left;\n  transform: scaleX(var(--level, 0));\n}\n#frst-hud button {\n  all: unset;\n  flex: none;\n  padding: 6px 14px;\n  margin-right: -8px;\n  border-radius: 999px;\n  cursor: pointer;\n  font-size: 13px;\n  color: var(--frst-on-accent, #0b0d14);\n  background: var(--frst-accent, #9db4ff);\n}\n#frst-hud button:focus-visible {\n  outline: 2px solid var(--frst-text, #fff);\n  outline-offset: 2px;\n}\n\n/* ---------- Command bar ---------- */\n\n#frst-cmd {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483500;\n  display: grid;\n  justify-items: center;\n  align-items: start;\n  padding: min(18vh, 180px) 20px 20px;\n  background: color-mix(in srgb, var(--frst-bg) 30%, transparent);\n}\n#frst-cmd[hidden] {\n  display: none;\n}\n.frst-cmd-sheet {\n  width: min(620px, 100%);\n  max-height: 100%;\n  display: flex;\n  flex-direction: column;\n  border-radius: 22px;\n  overflow: hidden;\n  font: 15px/1.35 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text);\n  background: color-mix(in srgb, var(--frst-raised) 86%, transparent);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 40px 100px -24px rgba(0, 0, 0, 0.75), 0 8px 24px -8px rgba(0, 0, 0, 0.4);\n}\n.frst-cmd-input {\n  all: unset;\n  box-sizing: border-box;\n  width: 100%;\n  padding: 20px 24px;\n  font: 400 21px/1.2 var(--frst-display, -apple-system, sans-serif);\n  letter-spacing: -0.01em;\n  color: var(--frst-text);\n  caret-color: var(--frst-accent);\n}\n.frst-cmd-input::placeholder {\n  color: var(--frst-text3);\n}\n.frst-cmd-list {\n  overflow-y: auto;\n  padding: 6px 8px 8px;\n  border-top: 0.5px solid var(--frst-sep);\n  scrollbar-width: none;\n}\n.frst-cmd-section {\n  padding: 10px 14px 5px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--frst-text2);\n}\n.frst-cmd-row {\n  display: grid;\n  grid-template-columns: 32px auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  min-height: 46px;\n  box-sizing: border-box;\n  padding: 6px 12px 6px 8px;\n  border-radius: 12px;\n  cursor: pointer;\n}\n.frst-cmd-row[aria-selected='true'] {\n  background: color-mix(in srgb, var(--frst-accent) 24%, transparent);\n}\n.frst-cmd-face {\n  width: 32px;\n  height: 32px;\n  display: grid;\n  place-items: center;\n  border-radius: 8px;\n  overflow: hidden;\n  color: var(--frst-text2);\n  background: color-mix(in srgb, var(--frst-text) 8%, transparent);\n}\n.frst-cmd-row[aria-selected='true'] .frst-cmd-face {\n  color: var(--frst-text);\n}\n.frst-cmd-face svg {\n  width: 18px;\n  height: 18px;\n}\n.frst-cmd-face img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.frst-cmd-title,\n.frst-cmd-detail {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.frst-cmd-title {\n  max-width: 360px;\n  font-weight: 550;\n}\n.frst-cmd-detail {\n  font-size: 13px;\n  color: var(--frst-text2);\n}\n.frst-cmd-row kbd {\n  grid-column: 4;\n  font: 500 12px/1 var(--frst-ui);\n  padding: 4px 7px;\n  border-radius: 6px;\n  color: var(--frst-text2);\n  background: color-mix(in srgb, var(--frst-text) 9%, transparent);\n}\n@media (prefers-reduced-motion: no-preference) {\n  #frst-hud:not([hidden]) {\n    animation: frst-drop 240ms var(--frst-ease, ease) both;\n  }\n  /* The colour fades rather than the whole layer: glass inside a fading layer can't see the page to blur it. */\n  #frst-cmd:not([hidden]) {\n    animation: frst-scrim 140ms ease;\n  }\n  #frst-cmd:not([hidden]) .frst-cmd-sheet {\n    animation: frst-sheet 260ms var(--frst-ease, ease) both;\n  }\n}\n@keyframes frst-scrim {\n  from {\n    background-color: transparent;\n  }\n}\n@keyframes frst-drop {\n  from {\n    opacity: 0;\n    transform: translate(-50%, -10px);\n  }\n  to {\n    opacity: 1;\n    transform: translate(-50%, 0);\n  }\n}\n@keyframes frst-sheet {\n  from {\n    opacity: 0;\n    transform: translateY(-8px) scale(0.98);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n/* ---------- Shortcut sheet ---------- */\n\n#frst-keys {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483500;\n  display: grid;\n  place-items: center;\n  padding: 24px;\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-bg, #111) 40%, transparent);\n}\n#frst-keys[hidden] {\n  display: none;\n}\n#frst-keys:focus {\n  outline: none;\n}\n.frst-keys-sheet {\n  box-sizing: border-box;\n  width: min(1120px, 100%);\n  max-height: 100%;\n  overflow-y: auto;\n  padding: 24px 30px 30px;\n  border-radius: 28px;\n  font: 500 14px/1.35 var(--frst-voice, -apple-system, sans-serif);\n  background: color-mix(in srgb, var(--frst-raised, #262a36) 88%, transparent);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 40px 100px -24px rgba(0, 0, 0, 0.75), 0 8px 24px -8px rgba(0, 0, 0, 0.4);\n}\n.frst-keys-sheet header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  margin-bottom: 14px;\n}\n.frst-keys-sheet :is(h2, h3, dl, dd) {\n  margin: 0;\n}\n.frst-keys-sheet h2 {\n  font-size: 23px;\n  font-weight: 780;\n  letter-spacing: -0.026em;\n}\n.frst-keys-sheet h3 {\n  padding-bottom: 6px;\n  font-size: 13px;\n  font-weight: 650;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-keys-groups {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));\n  gap: 24px 42px;\n}\n.frst-keys-groups > div > section + section {\n  margin-top: 22px;\n}\n.frst-keys-sheet dl > div {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  min-height: 38px;\n  border-top: 0.5px solid var(--frst-sep);\n}\n.frst-keys-sheet dd {\n  flex: none;\n  display: flex;\n  gap: 10px;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-caps {\n  display: inline-flex;\n  gap: 3px;\n}\n.frst-caps kbd {\n  box-sizing: border-box;\n  min-width: 25px;\n  height: 25px;\n  padding: 0 7px;\n  display: inline-grid;\n  place-items: center;\n  border-radius: 7px;\n  font: 600 12.5px/1 var(--frst-voice, -apple-system, sans-serif);\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-text, #fff) 11%, transparent);\n  box-shadow: inset 0 -1.5px 0 color-mix(in srgb, var(--frst-text, #fff) 12%, transparent), inset 0 0 0 0.5px color-mix(in srgb, var(--frst-text, #fff) 14%, transparent);\n}\n.frst-keys-close,\n.frst-keys-edit {\n  all: unset;\n  cursor: pointer;\n  border-radius: 999px;\n}\n.frst-keys-close {\n  width: 32px;\n  height: 32px;\n  display: grid;\n  place-items: center;\n}\n.frst-keys-close:hover {\n  background: color-mix(in srgb, var(--frst-text, #fff) 10%, transparent);\n}\n.frst-keys-close svg {\n  width: 18px;\n  height: 18px;\n  fill: currentColor;\n}\n.frst-keys-edit {\n  margin-top: 10px;\n  font-weight: 650;\n  color: var(--frst-accent, #9db4ff);\n}\n.frst-keys-edit:hover {\n  text-decoration: underline;\n}\n.frst-keys-close:focus-visible,\n.frst-keys-edit:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 2px;\n}\n@media (prefers-reduced-motion: no-preference) {\n  #frst-keys:not([hidden]) {\n    animation: frst-scrim 140ms ease;\n  }\n  #frst-keys:not([hidden]) .frst-keys-sheet {\n    animation: frst-sheet 260ms var(--frst-ease, ease) both;\n  }\n}\n\n/* ---------- What the system asks for ---------- */\n\n/* macOS \"Reduce transparency\": solid surfaces, whatever the Glass setting. */\n@media (prefers-reduced-transparency: reduce) {\n  html.frst-on.frst-on {\n    --frst-mat: var(--frst-surface);\n    --frst-mat-side: var(--frst-bg);\n    --frst-mat-raised: var(--frst-raised);\n    --frst-dock: var(--frst-surface);\n    --frst-bar-fill: var(--frst-bg);\n    --frst-filter: none;\n  }\n  html.frst-on ytmusic-player-bar {\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n  .frst-cmd-sheet,\n  .frst-keys-sheet {\n    background: var(--frst-raised);\n  }\n}\n/* macOS \"Increase contrast\": quiet text speaks up, and edges are drawn. */\n@media (prefers-contrast: more) {\n  html.frst-on {\n    --frst-text2: var(--frst-text) !important;\n    --frst-text3: var(--frst-text) !important;\n    --frst-sep: color-mix(in srgb, var(--frst-text) 45%, transparent) !important;\n  }\n  .frst-ly-line {\n    filter: none;\n  }\n  .frst-ly-line:not(.is-active) > .frst-sung {\n    opacity: 0.75;\n  }\n}\n"; document.head.append(st);
const defs = {"background/index.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const art_ts_1 = __r("shared/art.ts");
const color_ts_1 = __r("shared/color.ts");
const lyrics_ts_1 = __r("shared/lyrics.ts");
const lyrics_cache_ts_1 = __r("shared/lyrics-cache.ts");
const player_ts_1 = __r("shared/player.ts");
const cache = new Map();
function remember(map, key, value, max) {
    map.set(key, value);
    if (map.size > max)
        map.delete(map.keys().next().value);
}
async function seedsFor(url) {
    const hit = cache.get(url);
    if (hit)
        return hit;
    const res = await fetch(url, { credentials: 'omit' });
    if (!res.ok)
        throw new Error(`Artwork request failed: ${res.status}`);
    const bitmap = await createImageBitmap(await res.blob(), { resizeWidth: 48, resizeHeight: 48, resizeQuality: 'medium' });
    const canvas = new OffscreenCanvas(48, 48);
    const g = canvas.getContext('2d');
    if (!g)
        throw new Error('No 2D context');
    g.drawImage(bitmap, 0, 0);
    bitmap.close();
    const seeds = (0, color_ts_1.pickSeeds)(g.getImageData(0, 0, 48, 48).data);
    remember(cache, url, seeds, 100);
    return seeds;
}
const LRCLIB = 'https://lrclib.net/api/search';
const CLIENT = `Frost for YouTube Music v${chrome.runtime.getManifest().version}`;
let onDisk = null;
chrome.runtime.onInstalled.addListener(() => void chrome.storage.local.remove(lyrics_cache_ts_1.OLD_LYRICS_KEY));
const lyricsCache = () => (onDisk ??= chrome.storage.local
    .get(lyrics_cache_ts_1.LYRICS_KEY)
    .then((got) => (0, lyrics_cache_ts_1.parseCache)(got[lyrics_cache_ts_1.LYRICS_KEY]))
    .catch(() => ({})));
async function keepLyrics(key, lyrics) {
    onDisk = lyricsCache().then((c) => (0, lyrics_cache_ts_1.withLyrics)(c, key, lyrics, Date.now()));
    await chrome.storage.local.set({ [lyrics_cache_ts_1.LYRICS_KEY]: await onDisk });
}
async function search(params, q) {
    const res = await fetch(`${LRCLIB}?${new URLSearchParams(params)}`, {
        credentials: 'omit',
        headers: { 'Lrclib-Client': CLIENT },
        signal: AbortSignal.timeout(8000),
    });
    if (!res.ok)
        throw new Error(`LRCLIB answered ${res.status}`);
    const records = (0, lyrics_ts_1.parseRecords)(await res.json());
    return records.length ? (0, lyrics_ts_1.pickLyrics)(records, q.duration, q.artist) : null;
}
async function lyricsFor(q) {
    const title = (0, lyrics_ts_1.cleanTitle)(q.title, q.artist);
    const key = `${title}\u0000${q.artist}\u0000${Math.round(q.duration)}`.toLowerCase();
    const hit = (0, lyrics_cache_ts_1.fromCache)(await lyricsCache(), key, Date.now());
    if (hit)
        return hit;
    const lead = (0, lyrics_ts_1.primaryArtist)(q.artist);
    const tries = [
        { track_name: title, artist_name: q.artist },
        { track_name: title, artist_name: lead },
        { q: `${lead} ${title}`.trim() },
    ];
    const seen = new Set();
    const attempts = tries
        .map((p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v)))
        .filter((p) => {
        const k = JSON.stringify(p);
        return !seen.has(k) && seen.add(k);
    });
    const rank = { synced: 3, plain: 2, instrumental: 1, none: 0, error: 0 };
    let best = { kind: 'none' };
    for (const p of attempts) {
        const got = await search(p, q);
        if (got && rank[got.kind] > rank[best.kind])
            best = got;
        if (best.kind === 'synced')
            break;
    }
    void keepLyrics(key, best).catch((err) => console.warn('Frost: could not keep these lyrics', err));
    return best;
}
const NOTE_ID = 'frst-now';
async function noteIcon(art) {
    const fallback = chrome.runtime.getURL('icons/icon-128.png');
    if (!art || !art_ts_1.ART_HOSTS.test(art))
        return fallback;
    const res = await fetch((0, art_ts_1.artAtSize)(art, 160), { credentials: 'omit' });
    if (!res.ok)
        throw new Error(`Artwork request failed: ${res.status}`);
    const blob = await res.blob();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000)
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${blob.type || 'image/jpeg'};base64,${btoa(bin)}`;
}
async function notify(n) {
    const iconUrl = await noteIcon(n.art).catch((err) => {
        console.warn('Frost: notification cover unavailable', err);
        return chrome.runtime.getURL('icons/icon-128.png');
    });
    await chrome.notifications.clear(NOTE_ID);
    await chrome.notifications.create(NOTE_ID, {
        type: 'basic',
        iconUrl,
        title: n.title,
        message: n.artist,
        contextMessage: 'YouTube Music',
        silent: true,
        buttons: [{ title: 'Next' }],
    });
}
chrome.notifications.onClicked.addListener((id) => {
    if (id !== NOTE_ID)
        return;
    void (async () => {
        await chrome.notifications.clear(NOTE_ID);
        const tab = await (0, player_ts_1.findPlayerTab)();
        if (tab?.id === undefined)
            return;
        await chrome.tabs.update(tab.id, { active: true });
        if (tab.windowId !== undefined)
            await chrome.windows.update(tab.windowId, { focused: true });
    })().catch((err) => console.warn('Frost: could not bring YouTube Music forward', err));
});
chrome.notifications.onButtonClicked.addListener((id) => {
    if (id !== NOTE_ID)
        return;
    void (async () => {
        const tab = await (0, player_ts_1.findPlayerTab)();
        if (tab?.id !== undefined)
            await chrome.tabs.sendMessage(tab.id, { type: player_ts_1.MSG.control, control: { do: 'next' } });
    })().catch((err) => console.warn('Frost: could not skip from the notification', err));
});
const fromOurPage = (sender) => sender.id === chrome.runtime.id && !!sender.tab?.url?.startsWith('https://music.youtube.com/');
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg?.type === player_ts_1.MSG.notify) {
        const n = (0, player_ts_1.parseNotice)(msg.notice);
        if (fromOurPage(sender) && n)
            notify(n).catch((err) => console.warn('Frost: notification failed', err));
        return;
    }
    if (msg?.type === player_ts_1.MSG.replay) {
        if (fromOurPage(sender))
            void chrome.tabs.create({ url: chrome.runtime.getURL('replay.html') });
        return;
    }
    if (msg?.type === player_ts_1.MSG.editKeys) {
        if (fromOurPage(sender))
            void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
        return;
    }
    if (msg?.type === player_ts_1.MSG.keys) {
        globalShortcuts()
            .then((keys) => reply({ keys }))
            .catch(() => reply({ keys: [] }));
        return true;
    }
    if (msg?.type === player_ts_1.MSG.seeds) {
        if (!fromOurPage(sender) || typeof msg.url !== 'string' || !art_ts_1.ART_HOSTS.test(msg.url)) {
            reply({ seeds: null });
            return;
        }
        seedsFor(msg.url)
            .then((seeds) => reply({ seeds }))
            .catch((err) => {
            console.warn('Frost: could not read artwork colours', err);
            reply({ seeds: null });
        });
        return true;
    }
    if (msg?.type === player_ts_1.MSG.lyrics) {
        const q = (0, lyrics_ts_1.parseQuery)(msg.query);
        if (!fromOurPage(sender) || !q) {
            reply({ lyrics: { kind: 'error' } });
            return;
        }
        lyricsFor(q)
            .then((lyrics) => reply({ lyrics }))
            .catch((err) => {
            console.warn('Frost: lyrics lookup failed', err);
            reply({ lyrics: { kind: 'error' } });
        });
        return true;
    }
});
async function globalShortcuts() {
    const order = Object.keys(player_ts_1.COMMANDS);
    const all = await chrome.commands.getAll();
    return all
        .filter((c) => c.name && c.description)
        .sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
        .map((c) => ({ does: c.description, keys: c.shortcut ?? '' }));
}
chrome.commands.onCommand.addListener((name) => {
    const control = player_ts_1.COMMANDS[name];
    if (!control)
        return;
    void (async () => {
        const tab = await (0, player_ts_1.findPlayerTab)();
        if (tab?.id === undefined)
            return;
        await chrome.tabs.sendMessage(tab.id, { type: player_ts_1.MSG.control, control });
    })().catch((err) => console.warn(`Frost: shortcut "${name}" had no player to reach`, err));
});

},
"shared/art.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ART_HOSTS = void 0;
exports.artAtSize = artAtSize;
exports.formatTime = formatTime;
exports.formatSpan = formatSpan;
exports.parseTime = parseTime;
exports.splitByline = splitByline;
exports.ART_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|ggpht\.com|ytimg\.com)\//i;
function artAtSize(url, size) {
    if (!/googleusercontent\.com|ggpht\.com/.test(url))
        return url;
    if (/=w\d+-h\d+/.test(url))
        return url.replace(/=w\d+-h\d+/, `=w${size}-h${size}`);
    if (/=s\d+/.test(url))
        return url.replace(/=s\d+/, `=s${size}`);
    return url;
}
function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0)
        return '0:00';
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
function formatSpan(seconds) {
    const m = Math.max(1, Math.round(seconds / 60));
    if (m < 60)
        return `${m} min`;
    return m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`;
}
function parseTime(text) {
    const m = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/.exec(text);
    return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}
function splitByline(byline) {
    const parts = byline
        .split('•')
        .map((p) => p.trim())
        .filter(Boolean);
    return { artist: parts[0] ?? '', album: parts.length > 2 && /^\d{4}$/.test(parts[parts.length - 1]) ? parts[1] : '' };
}

},
"shared/color.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clamp = void 0;
exports.rgbToHsl = rgbToHsl;
exports.hslToRgb = hslToRgb;
exports.toHex = toHex;
exports.fromHex = fromHex;
exports.rgba = rgba;
exports.luminance = luminance;
exports.contrast = contrast;
exports.pushToContrast = pushToContrast;
exports.pickSeeds = pickSeeds;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
exports.clamp = clamp;
function rgbToHsl([r, g, b]) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    if (max === min)
        return { h: 0, s: 0, l };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === rn)
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn)
        h = (bn - rn) / d + 2;
    else
        h = (rn - gn) / d + 4;
    return { h: h * 60, s, l };
}
function hslToRgb({ h, s, l }) {
    const hh = (((h % 360) + 360) % 360) / 360;
    if (s === 0) {
        const v = Math.round(l * 255);
        return [v, v, v];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const ch = (t) => {
        let tt = t;
        if (tt < 0)
            tt += 1;
        if (tt > 1)
            tt -= 1;
        if (tt < 1 / 6)
            return p + (q - p) * 6 * tt;
        if (tt < 1 / 2)
            return q;
        if (tt < 2 / 3)
            return p + (q - p) * (2 / 3 - tt) * 6;
        return p;
    };
    return [Math.round(ch(hh + 1 / 3) * 255), Math.round(ch(hh) * 255), Math.round(ch(hh - 1 / 3) * 255)];
}
function toHex([r, g, b]) {
    return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}
function fromHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m)
        throw new Error(`Not a 6-digit hex colour: ${hex}`);
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba([r, g, b], a) {
    return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
}
function channel(v) {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance([r, g, b]) {
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function pushToContrast(fg, bg, min) {
    const step = luminance(bg) > 0.4 ? -0.02 : 0.02;
    let c = { ...fg };
    const room = () => (step > 0 ? c.l < 0.95 : c.l > 0.05);
    while (contrast(hslToRgb(c), bg) < min && room())
        c = { ...c, l: clamp(c.l + step, 0.05, 0.95) };
    return c;
}
function pickSeeds(data) {
    const count = new Uint32Array(4096);
    const sum = new Float64Array(4096 * 3);
    let total = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
        if (data[i + 3] < 128)
            continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        count[k]++;
        sum[k * 3] += r;
        sum[k * 3 + 1] += g;
        sum[k * 3 + 2] += b;
        total++;
    }
    if (total === 0)
        return { dominant: [24, 24, 28], vibrant: null };
    const avg = (k) => [sum[k * 3] / count[k], sum[k * 3 + 1] / count[k], sum[k * 3 + 2] / count[k]];
    let domKey = 0;
    let vibKey = -1;
    let vibScore = 0;
    const minCount = Math.max(1, total * 0.004);
    for (let k = 0; k < 4096; k++) {
        if (count[k] === 0)
            continue;
        if (count[k] > count[domKey])
            domKey = k;
        if (count[k] < minCount)
            continue;
        const { s, l } = rgbToHsl(avg(k));
        if (s < 0.28 || l < 0.18 || l > 0.86)
            continue;
        const score = Math.pow(count[k], 0.55) * s * (1 - Math.abs(l - 0.55));
        if (score > vibScore) {
            vibScore = score;
            vibKey = k;
        }
    }
    const round = (c) => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];
    return { dominant: round(avg(domKey)), vibrant: vibKey >= 0 ? round(avg(vibKey)) : null };
}

},
"shared/lyrics.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nudged = exports.songKey = exports.NUDGE_STEP = exports.NUDGES_KEY = exports.lineEnd = exports.DURATION_TOLERANCE = void 0;
exports.parseLrc = parseLrc;
exports.lineAt = lineAt;
exports.withBreaks = withBreaks;
exports.parseNudges = parseNudges;
exports.withNudge = withNudge;
exports.cleanTitle = cleanTitle;
exports.sameArtist = sameArtist;
exports.primaryArtist = primaryArtist;
exports.parseRecords = parseRecords;
exports.sameTiming = sameTiming;
exports.pickLyrics = pickLyrics;
exports.parseQuery = parseQuery;
exports.parseLyrics = parseLyrics;
exports.totalFromTimeInfo = totalFromTimeInfo;
const lyricsfile_ts_1 = __r("shared/lyricsfile.ts");
exports.DURATION_TOLERANCE = 3;
const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
const WORD_STAMP = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/;
const seconds = (min, sec, frac) => Number(min) * 60 + Number(sec) + (frac ? Number(`0.${frac}`) : 0);
function parseLrc(lrc) {
    const offsetTag = /^\[offset:\s*([+-]?\d+)\s*\]/im.exec(lrc);
    const shift = offsetTag ? Number(offsetTag[1]) / 1000 : 0;
    const out = [];
    for (const raw of lrc.split(/\r?\n/)) {
        const stamps = [...raw.matchAll(STAMP)];
        if (!stamps.length)
            continue;
        const body = raw.replace(STAMP, '');
        const times = stamps.map((m) => Math.max(0, seconds(m[1], m[2], m[3]) - shift));
        const { text, words, end } = parseWords(body, times[0], shift);
        for (const time of times) {
            if (words && stamps.length === 1)
                out.push({ time, text, ...(end === undefined ? {} : { end }), words });
            else
                out.push({ time, text });
        }
    }
    out.sort((a, b) => a.time - b.time);
    return out.filter((l, i) => l.text || (i > 0 && out[i - 1].text));
}
function parseWords(body, start, shift) {
    const tidy = (s) => s.replace(/\s+/g, ' ');
    const pieces = body.split(WORD_STAMP);
    const text = tidy(pieces.filter((_, i) => i % 4 === 0).join('')).trim();
    if (pieces.length === 1 || !text)
        return { text };
    const words = [];
    let at = start;
    let end;
    for (let i = 0; i < pieces.length; i += 4) {
        if (i)
            at = Math.max(0, seconds(pieces[i - 3], pieces[i - 2], pieces[i - 1]) - shift);
        const said = tidy(pieces[i]);
        const last = words.at(-1);
        if (last && last.end === undefined)
            last.end = at;
        if (said.trim())
            words.push({ text: words.length ? said : said.trimStart(), start: at });
        else if (i === pieces.length - 1 && i)
            end = at;
    }
    return { text, words, end };
}
function lineAt(lines, t) {
    let lo = 0;
    let hi = lines.length - 1;
    let found = -1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (lines[mid].time <= t) {
            found = mid;
            lo = mid + 1;
        }
        else
            hi = mid - 1;
    }
    return found;
}
const INTRO = 4;
const REST = 5;
const lineEnd = (l) => l.words?.at(-1)?.end ?? l.end ?? null;
exports.lineEnd = lineEnd;
function withBreaks(lines) {
    const out = lines.length && lines[0].time > INTRO ? [{ time: 0, text: '' }] : [];
    lines.forEach((l, i) => {
        out.push(l);
        const end = (0, exports.lineEnd)(l);
        const next = lines[i + 1];
        if (end !== null && l.text && next?.text && next.time - end > REST)
            out.push({ time: end + 0.4, text: '' });
    });
    return out;
}
exports.NUDGES_KEY = 'frost:nudges';
exports.NUDGE_STEP = 0.25;
const NUDGE_MAX = 15;
const NUDGE_SONGS = 400;
const songKey = (title, artist) => `${title}\u0000${artist}`.toLowerCase();
exports.songKey = songKey;
function parseNudges(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v))
        return {};
    const fine = (n) => typeof n === 'number' && Number.isFinite(n) && n !== 0 && Math.abs(n) <= NUDGE_MAX;
    return Object.fromEntries(Object.entries(v).filter((e) => fine(e[1])));
}
const nudged = (now, dir) => Math.min(NUDGE_MAX, Math.max(-NUDGE_MAX, Math.round((now + dir * exports.NUDGE_STEP) * 100) / 100));
exports.nudged = nudged;
function withNudge(all, key, seconds) {
    const rest = Object.entries(all).filter(([k]) => k !== key);
    if (seconds)
        rest.push([key, seconds]);
    return Object.fromEntries(rest.slice(-NUDGE_SONGS));
}
const NOISE = /\s*[([](?:[^)\]]*\b(?:official|video|audio|lyrics?|visuali[sz]er|mv|m\/v|hd|hq|4k|remaster(?:ed)?|explicit|clean)\b[^)\]]*)[)\]]/gi;
function cleanTitle(title, artist = '') {
    let t = title.replace(NOISE, '').trim();
    const dash = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
    if (dash && artist) {
        if (sameArtist(dash[1], primaryArtist(artist)))
            t = dash[2];
    }
    return t.replace(/\s+/g, ' ').trim() || title.trim();
}
function sameArtist(a, b) {
    const x = a.trim().toLowerCase();
    const y = b.trim().toLowerCase();
    return !!x && !!y && (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `));
}
function primaryArtist(artist) {
    return artist.split(/\s*(?:,|&|\bx\b|\band\b|\bfeat\.?|\bft\.?|\bwith\b)\s*/i)[0].trim() || artist.trim();
}
const str = (v) => (typeof v === 'string' ? v : '');
const lyricText = (v, max = 100_000) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : null);
function parseRecords(json) {
    if (!Array.isArray(json))
        return [];
    const out = [];
    for (const r of json.slice(0, 50)) {
        if (!r || typeof r !== 'object')
            continue;
        const o = r;
        out.push({
            trackName: str(o.trackName),
            artistName: str(o.artistName),
            duration: typeof o.duration === 'number' && Number.isFinite(o.duration) ? o.duration : 0,
            instrumental: o.instrumental === true,
            plainLyrics: lyricText(o.plainLyrics),
            syncedLyrics: lyricText(o.syncedLyrics),
            lyricsfile: typeof o.lyricsfile === 'string' && o.lyricsfile.length < 600_000 ? lyricText(o.lyricsfile, 600_000) : null,
        });
    }
    return out;
}
function pickLines(versions) {
    let best = null;
    for (const v of versions) {
        const byWord = v.file ? soundWords((0, lyricsfile_ts_1.parseLyricsfile)(v.file) ?? []) : [];
        const lrc = v.lrc ? soundWords(parseLrc(v.lrc)) : [];
        const lines = [byWord, lrc].find((ls) => ls.some((l) => l.words)) ?? [lrc, byWord].find((ls) => ls.some((l) => l.text));
        if (!lines)
            continue;
        const timed = lines.some((l) => l.words);
        if (timed && (!best || v.gap <= best.gap + 0.5 || sameTiming(best.lines, lines)))
            return lines;
        best ??= { gap: v.gap, lines };
    }
    return best?.lines ?? null;
}
function soundWords(lines) {
    return lines.map((l, i) => {
        if (!l.words)
            return l;
        const until = lines.slice(i + 1).find((n) => n.time > l.time)?.time ?? Infinity;
        let last = l.time - 0.5;
        const sound = l.words.every((w) => {
            const ok = w.start >= last && w.start < until + 2 && (w.end === undefined || w.end >= w.start);
            last = w.start;
            return ok;
        });
        if (sound && l.words.length)
            return l;
        const { words: _, ...rest } = l;
        return rest;
    });
}
const bare = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
function sameTiming(a, b) {
    const off = [];
    let from = 0;
    for (const l of a) {
        const text = bare(l.text);
        if (!text)
            continue;
        const at = b.findIndex((o, i) => i >= from && bare(o.text) === text);
        if (at < 0)
            continue;
        off.push(Math.abs(b[at].time - l.time));
        from = at + 1;
    }
    off.sort((x, y) => x - y);
    return off.length >= 3 && off[off.length >> 1] <= 0.6;
}
function pickLyrics(records, duration, artist) {
    const fits = (r) => !duration || !r.duration || Math.abs(r.duration - duration) <= exports.DURATION_TOLERANCE;
    const gap = (r) => (duration && r.duration ? Math.abs(r.duration - duration) : 0);
    const near = records.filter(fits).sort((a, b) => gap(a) - gap(b));
    const lines = pickLines(near.map((r) => ({ gap: gap(r), lrc: r.syncedLyrics, file: r.lyricsfile })));
    if (lines)
        return { kind: 'synced', lines };
    const lead = primaryArtist(artist);
    const plain = near.find((r) => r.plainLyrics) ?? records.find((r) => r.plainLyrics && sameArtist(primaryArtist(r.artistName), lead));
    if (plain)
        return { kind: 'plain', text: plain.plainLyrics };
    if (near.some((r) => r.instrumental))
        return { kind: 'instrumental' };
    return { kind: 'none' };
}
function parseQuery(v) {
    if (!v || typeof v !== 'object')
        return null;
    const o = v;
    const title = str(o.title).trim().slice(0, 300);
    const artist = str(o.artist).trim().slice(0, 300);
    if (!title)
        return null;
    const d = typeof o.duration === 'number' && Number.isFinite(o.duration) && o.duration > 0 && o.duration < 36_000 ? o.duration : 0;
    return { title, artist, album: str(o.album).trim().slice(0, 300), duration: d };
}
const isWord = (w) => {
    const o = w;
    return !!o && typeof o === 'object' && typeof o.text === 'string' && typeof o.start === 'number' && (o.end === undefined || typeof o.end === 'number');
};
function parseLyrics(v) {
    if (!v || typeof v !== 'object')
        return { kind: 'error' };
    const o = v;
    switch (o.kind) {
        case 'synced':
            if (!Array.isArray(o.lines))
                return { kind: 'error' };
            return {
                kind: 'synced',
                lines: o.lines
                    .filter((l) => !!l && typeof l === 'object' && typeof l.time === 'number' && typeof l.text === 'string')
                    .map((l) => ({
                    time: l.time,
                    text: l.text,
                    ...(typeof l.end === 'number' ? { end: l.end } : {}),
                    ...(Array.isArray(l.words) && l.words.length && l.words.every(isWord) ? { words: l.words.map(({ text, start, end }) => ({ text, start, ...(end === undefined ? {} : { end }) })) } : {}),
                })),
            };
        case 'plain':
            return typeof o.text === 'string' ? { kind: 'plain', text: o.text } : { kind: 'error' };
        case 'instrumental':
        case 'none':
            return { kind: o.kind };
        default:
            return { kind: 'error' };
    }
}
function totalFromTimeInfo(text) {
    const m = /\/\s*(?:(\d+):)?(\d{1,2}):(\d{2})/.exec(text);
    if (!m)
        return 0;
    return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

},
"shared/lyricsfile.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseLyricsfile = parseLyricsfile;
function parseLyricsfile(yaml) {
    const rows = yaml.split(/\r?\n/);
    if (!rows.some((r) => /^version:\s*(['"]?)1\.0\1\s*$/.test(r)))
        return null;
    const from = rows.findIndex((r) => /^lines:\s*$/.test(r));
    if (from < 0)
        return null;
    const lines = [];
    let line = null;
    let word = null;
    let lineDash = -1;
    let wordDash = -1;
    for (const row of rows.slice(from + 1)) {
        if (!row.trim())
            continue;
        const m = /^( *)(- +)?([a-z_]+):(?: (.*))?$/.exec(row);
        if (!m)
            return null;
        const [, pad, dash, key, raw = ''] = m;
        const indent = pad.length;
        if (!dash && indent === 0)
            break;
        if (dash) {
            if (lineDash < 0)
                lineDash = indent;
            if (indent === lineDash) {
                line = {};
                word = null;
                lines.push(line);
            }
            else {
                if (!line || indent < lineDash)
                    return null;
                wordDash = indent;
                word = {};
                (line.words ??= []).push(word);
            }
        }
        else if (indent <= wordDash)
            word = null;
        if (!line)
            return null;
        const into = word ?? line;
        if (key === 'text') {
            const text = scalar(raw);
            if (text === null)
                return null;
            into.text = text;
        }
        else if (key === 'start_ms' || key === 'end_ms') {
            if (raw === 'null' || raw === '~' || raw === '')
                continue;
            if (!/^\d+$/.test(raw))
                return null;
            if (key === 'end_ms')
                into.end = Number(raw) / 1000;
            else if (word)
                word.start = Number(raw) / 1000;
            else
                line.time = Number(raw) / 1000;
        }
    }
    const whole = lines.filter((l) => Number.isFinite(l.time) && typeof l.text === 'string');
    if (!whole.length)
        return null;
    for (const l of whole) {
        l.text = l.text.replace(/\s+/g, ' ').trim();
        if (l.words && !l.words.every((w) => typeof w.text === 'string' && Number.isFinite(w.start)))
            delete l.words;
    }
    return whole.sort((a, b) => a.time - b.time);
}
function scalar(raw) {
    const s = raw.trimEnd();
    if (s.startsWith("'"))
        return s.length > 1 && s.endsWith("'") ? s.slice(1, -1).replaceAll("''", "'") : null;
    if (s.startsWith('"')) {
        try {
            return JSON.parse(s);
        }
        catch {
            return null;
        }
    }
    return /^[|>&*!]/.test(s) ? null : s;
}

},
"shared/lyrics-cache.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OLD_LYRICS_KEY = exports.LYRICS_KEY = void 0;
exports.parseCache = parseCache;
exports.fromCache = fromCache;
exports.withLyrics = withLyrics;
const lyrics_ts_1 = __r("shared/lyrics.ts");
exports.LYRICS_KEY = 'frost:lyrics-2';
exports.OLD_LYRICS_KEY = 'frost:lyrics';
const DAY = 86_400_000;
const MAX = 200;
const MISS_DAYS = 2;
const HIT_DAYS = 90;
function parseCache(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v))
        return {};
    const out = {};
    for (const [k, e] of Object.entries(v)) {
        const o = e;
        if (!o || typeof o !== 'object' || typeof o.t !== 'number')
            continue;
        const lyrics = (0, lyrics_ts_1.parseLyrics)(o.lyrics);
        if (lyrics.kind !== 'error')
            out[k] = { t: o.t, lyrics };
    }
    return out;
}
function fromCache(cache, key, now) {
    const e = Object.hasOwn(cache, key) ? cache[key] : undefined;
    if (!e)
        return null;
    const days = e.lyrics.kind === 'none' ? MISS_DAYS : HIT_DAYS;
    return now - e.t < days * DAY ? e.lyrics : null;
}
function withLyrics(cache, key, lyrics, now) {
    if (lyrics.kind === 'error')
        return cache;
    const all = Object.entries({ ...cache, [key]: { t: now, lyrics } });
    if (all.length > MAX)
        all.sort((a, b) => b[1].t - a[1].t).length = MAX;
    return Object.fromEntries(all);
}

},
"shared/player.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YTM = exports.COMMANDS = exports.MSG = void 0;
exports.parseNotice = parseNotice;
exports.parseControl = parseControl;
exports.findPlayerTab = findPlayerTab;
const practice_ts_1 = __r("shared/practice.ts");
const sleep_ts_1 = __r("shared/sleep.ts");
exports.MSG = {
    control: 'frost:control',
    state: 'frost:state',
    lyrics: 'frost:lyrics',
    room: 'frost:room',
    commands: 'frost:commands',
    replay: 'frost:replay',
    seeds: 'frost:seeds',
    notify: 'frost:notify',
    keys: 'frost:keys',
    editKeys: 'frost:edit-keys',
};
function parseNotice(v) {
    if (!v || typeof v !== 'object')
        return null;
    const o = v;
    if (typeof o.title !== 'string' || !o.title.trim())
        return null;
    return {
        title: o.title.trim().slice(0, 200),
        artist: typeof o.artist === 'string' ? o.artist.trim().slice(0, 200) : '',
        art: typeof o.art === 'string' && o.art.startsWith('https://') ? o.art : null,
    };
}
function parseControl(v) {
    if (!v || typeof v !== 'object')
        return null;
    const o = v;
    switch (o.do) {
        case 'toggle':
        case 'prev':
        case 'next':
        case 'like':
        case 'loop':
            return { do: o.do };
        case 'seek':
            return typeof o.to === 'number' && Number.isFinite(o.to) && o.to >= 0 ? { do: 'seek', to: o.to } : null;
        case 'speed': {
            const to = (0, practice_ts_1.parseSpeed)(o.to);
            return to === null ? null : { do: 'speed', to };
        }
        case 'sleep': {
            const choice = (0, sleep_ts_1.parseSleepChoice)(o.choice);
            return choice === null ? null : { do: 'sleep', choice };
        }
        default:
            return null;
    }
}
exports.COMMANDS = {
    'play-pause': { do: 'toggle' },
    'previous-track': { do: 'prev' },
    'next-track': { do: 'next' },
    'like-track': { do: 'like' },
    'loop-section': { do: 'loop' },
};
exports.YTM = 'https://music.youtube.com/';
async function findPlayerTab() {
    const tabs = await chrome.tabs.query({ url: `${exports.YTM}*` });
    return tabs.find((t) => t.audible) ?? tabs.find((t) => t.active && t.highlighted) ?? tabs.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}

},
"shared/practice.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatSpeed = exports.SPEEDS = exports.NO_LOOP = void 0;
exports.markLoop = markLoop;
exports.untilJump = untilJump;
exports.stepSpeed = stepSpeed;
exports.parseSpeed = parseSpeed;
exports.NO_LOOP = { a: null, b: null };
const MIN_LOOP = 1;
function markLoop(loop, t) {
    if (loop.a !== null && loop.b !== null)
        return { ...exports.NO_LOOP };
    if (loop.a === null || t - loop.a < MIN_LOOP)
        return { a: t, b: null };
    return { a: loop.a, b: t };
}
function untilJump(loop, t) {
    if (loop.a === null || loop.b === null)
        return null;
    if (t < loop.a - 0.5 || t > loop.b + 0.75)
        return null;
    return Math.max(0, loop.b - t);
}
exports.SPEEDS = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
function stepSpeed(rate, dir) {
    const next = dir > 0 ? exports.SPEEDS.find((s) => s > rate + 0.001) : exports.SPEEDS.filter((s) => s < rate - 0.001).at(-1);
    return next ?? (dir > 0 ? exports.SPEEDS[exports.SPEEDS.length - 1] : exports.SPEEDS[0]);
}
function parseSpeed(v) {
    return exports.SPEEDS.includes(v) ? v : null;
}
const formatSpeed = (rate) => `${+rate.toFixed(2)}×`;
exports.formatSpeed = formatSpeed;

},
"shared/sleep.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FADE_MS = exports.SLEEP_CHOICES = void 0;
exports.startSleep = startSleep;
exports.sleepLeft = sleepLeft;
exports.fadeFactor = fadeFactor;
exports.parseSleepChoice = parseSleepChoice;
exports.formatLeft = formatLeft;
exports.SLEEP_CHOICES = ['off', 15, 30, 45, 60, 'track'];
exports.FADE_MS = 12_000;
function startSleep(choice, now) {
    if (choice === 'off')
        return { mode: 'off' };
    if (choice === 'track')
        return { mode: 'track' };
    return { mode: 'timer', endsAt: now + choice * 60_000 };
}
function sleepLeft(s, now, trackLeftMs) {
    if (s.mode === 'off')
        return null;
    if (s.mode === 'timer')
        return Math.max(0, s.endsAt - now);
    return trackLeftMs === null ? null : Math.max(0, trackLeftMs);
}
function fadeFactor(leftMs, fadeMs = exports.FADE_MS) {
    if (leftMs >= fadeMs)
        return 1;
    if (leftMs <= 0)
        return 0;
    const x = leftMs / fadeMs;
    return x * x;
}
function parseSleepChoice(v) {
    return exports.SLEEP_CHOICES.includes(v) ? v : null;
}
function formatLeft(ms) {
    const s = Math.ceil(ms / 1000);
    if (s < 60)
        return `${s} s`;
    return `${Math.ceil(s / 60)} min`;
}

},
"content/page.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const queue_art_ts_1 = __r("shared/queue-art.ts");
document.addEventListener(queue_art_ts_1.ASK_ART, () => {
    for (const row of document.querySelectorAll('ytmusic-player-queue-item')) {
        const url = row.data?.thumbnail?.thumbnails?.at(-1)?.url;
        if (typeof url === 'string' && row.getAttribute(queue_art_ts_1.ART_ATTR) !== url)
            row.setAttribute(queue_art_ts_1.ART_ATTR, url);
    }
});

},
"shared/queue-art.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ART_ATTR = exports.ASK_ART = void 0;
exports.ASK_ART = 'frost:queue-art';
exports.ART_ATTR = 'data-frst-art';

},
"content/index.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const art_ts_1 = __r("shared/art.ts");
const player_ts_1 = __r("shared/player.ts");
const practice_ts_1 = __r("shared/practice.ts");
const settings_ts_1 = __r("shared/settings.ts");
const shortcuts_ts_1 = __r("shared/shortcuts.ts");
const sleep_ts_1 = __r("shared/sleep.ts");
const themes_ts_1 = __r("shared/themes.ts");
const backdrop_ts_1 = __r("content/backdrop.ts");
const command_bar_ts_1 = __r("content/command-bar.ts");
const commands_ts_1 = __r("content/commands.ts");
const dock_extras_ts_1 = __r("content/dock-extras.ts");
const dom_ts_1 = __r("content/dom.ts");
const hud_ts_1 = __r("content/hud.ts");
const lyrics_ts_1 = __r("content/lyrics.ts");
const mini_ts_1 = __r("content/mini.ts");
const practice_ts_2 = __r("content/practice.ts");
const replay_ts_1 = __r("content/replay.ts");
const room_ts_1 = __r("content/room.ts");
const shortcut_sheet_ts_1 = __r("content/shortcut-sheet.ts");
const sleep_ts_2 = __r("content/sleep.ts");
const tilt_ts_1 = __r("content/tilt.ts");
const track_ts_1 = __r("content/track.ts");
const root = document.documentElement;
const tilt = new tilt_ts_1.Tilt();
const hud = new hud_ts_1.Hud();
const backdrop = new backdrop_ts_1.Backdrop({ id: 'frst-backdrop' });
const lyrics = new lyrics_ts_1.LyricsStore();
const practice = new practice_ts_2.Practice(() => room.practiceState());
const saveReadings = (r) => change({ ...r });
const shortcuts = new shortcut_sheet_ts_1.ShortcutSheet(async () => (0, shortcuts_ts_1.parseGlobals)((await tell({ type: player_ts_1.MSG.keys }, 'list the shortcuts'))?.keys), () => void tell({ type: player_ts_1.MSG.editKeys }, 'open the shortcut settings'));
const room = new room_ts_1.Room(lyrics, saveReadings, practice, () => shortcuts.open());
const mini = new mini_ts_1.MiniPlayer(lyrics);
const sleep = new sleep_ts_2.SleepTimer(() => renderSleepChip());
const recorder = new replay_ts_1.Recorder();
const openRoom = (mode) => (mode && room.isOpen ? room.setLyricsMode(true) : room.open(mode));
const caption = new dock_extras_ts_1.Caption(lyrics, () => openRoom('lyrics'));
const commands = new command_bar_ts_1.CommandBar(() => (0, commands_ts_1.buildCommands)({
    settings,
    track,
    hud,
    speed: practice.speed,
    looping: practice.loop.a !== null,
    sleeping: sleep.state.mode !== 'off',
    change,
    openRoom,
    toggleMini: mini_ts_1.MiniPlayer.supported ? toggleMini : null,
    openShortcuts: () => shortcuts.open(),
    openReplay: () => void tell({ type: player_ts_1.MSG.replay }, 'open Replay'),
    setSpeed,
    markLoop,
    setSleep: (c) => {
        sleep.set(c);
        hud.show(c === 'off' ? 'Sleep timer off' : c === 'track' ? 'Sleeping when this song ends' : `Sleeping in ${c} minutes`, { icon: dom_ts_1.ICONS.moon });
    },
}), commands_ts_1.searchFor);
let settings = { ...settings_ts_1.DEFAULTS };
let track = null;
let seeds = null;
let palette = (0, themes_ts_1.staticPalette)((0, themes_ts_1.themeById)('nocturne'), 'theme');
const CLASS_PREFIXES = ['frst-glass-', 'frst-covers-', 'frst-type-', 'frst-theme-', 'frst-ly-size-'];
function change(patch) {
    settings = (0, settings_ts_1.sanitize)({ ...settings, ...patch });
    applySettings();
    (0, settings_ts_1.saveSettings)(settings).catch((err) => {
        if (!retired())
            console.warn('Frost: could not save the setting', err);
    });
}
let warnedRetired = false;
function retired() {
    if (chrome.runtime?.id)
        return false;
    if (!warnedRetired) {
        warnedRetired = true;
        hud.show('Frost was updated. Reload to use the new version.', { icon: dom_ts_1.ICONS.reload, action: { label: 'Reload', run: () => location.reload() } });
    }
    return true;
}
async function tell(message, doing) {
    if (retired())
        return undefined;
    try {
        return (await chrome.runtime.sendMessage(message));
    }
    catch (err) {
        if (!retired())
            console.warn(`Frost: could not ${doing}`, err);
        return undefined;
    }
}
function applyClasses() {
    const s = settings;
    const keep = [...root.classList].filter((c) => !CLASS_PREFIXES.some((p) => c.startsWith(p)));
    root.className = keep.join(' ');
    root.classList.toggle('frst-on', s.enabled);
    root.classList.toggle('frst-backdrop', s.enabled && s.backdrop);
    root.classList.toggle('frst-motion', s.enabled && s.motion);
    root.classList.toggle('frst-hide-upsell', s.enabled && s.hideUpsell);
    if (s.enabled) {
        root.classList.add(`frst-glass-${s.glass}`, `frst-covers-${s.covers}`, `frst-type-${s.type}`, `frst-theme-${s.theme}`, `frst-ly-size-${s.lyricsSize}`);
    }
    root.style.setProperty('--frst-bd-strength', (0.15 + (s.backdropStrength / 100) * 0.7).toFixed(2));
    root.classList.toggle('frst-lyrics-on', s.enabled && s.lyrics);
    tilt.setEnabled(s.enabled && s.covers !== 'flat');
    room.setCovers(s.covers);
    room.setLyricsEnabled(s.enabled && s.lyrics);
    room.setVisualizer(s.enabled && s.visualizer);
    caption.setEnabled(s.enabled && s.lyrics && s.caption);
    recorder.setEnabled(s.enabled && s.replay);
    lyrics.setEnabled(s.enabled && s.lyrics);
    if (s.romanize !== lyrics.readings.romanize || s.translate !== lyrics.readings.translate)
        lyrics.setReadings({ romanize: s.romanize, translate: s.translate });
    if (!s.enabled) {
        if (mini.isOpen)
            mini.close();
        if (room.isOpen)
            room.close();
        if (commands.isOpen)
            commands.close();
        if (shortcuts.isOpen)
            shortcuts.close();
        if (practice.speed !== 1)
            practice.setSpeed(1);
        if (practice.loop.a !== null)
            practice.clearLoop();
    }
    syncLyricsTab();
}
function applySettings() {
    applyClasses();
    applyPalette();
}
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
systemDark.addEventListener('change', () => settings.appearance === 'auto' && applyPalette());
function applyPalette() {
    const theme = (0, themes_ts_1.chosenTheme)(settings.theme, settings.custom);
    const mode = (0, themes_ts_1.resolveMode)(settings.appearance, systemDark.matches);
    root.classList.toggle('frst-light', settings.enabled && mode === 'light');
    palette = theme.id === 'cover' && seeds ? (0, themes_ts_1.coverPalette)(seeds, settings.accent, mode) : (0, themes_ts_1.staticPalette)(theme, settings.accent, mode);
    const vars = (0, themes_ts_1.paletteToCss)(palette);
    for (const [k, v] of Object.entries(vars))
        root.style.setProperty(k, v);
    mini.paint(vars);
    publishNow();
}
function publishNow() {
    if (retired())
        return;
    void chrome.storage.local
        .set({ [settings_ts_1.NOW_KEY]: { title: track?.title ?? '', artist: track?.artist ?? '', art: track?.art ?? null, palette } })
        .catch((err) => console.warn('Frost: could not share what is playing with the popup', err));
}
const seedCache = new Map();
async function loadSeeds(art) {
    if (!art)
        return;
    const url = (0, art_ts_1.artAtSize)(art, 120);
    let s = seedCache.get(url);
    if (!s) {
        s = (await tell({ type: player_ts_1.MSG.seeds, url }, 'read the cover colours'))?.seeds;
        if (!s)
            return;
        seedCache.set(url, s);
        if (seedCache.size > 60)
            seedCache.delete(seedCache.keys().next().value);
    }
    if (track?.art !== art)
        return;
    seeds = s;
    applyPalette();
}
const sleepChip = (0, dom_ts_1.h)('button', { class: 'frst-chip', type: 'button', hidden: true }, (0, dom_ts_1.icon)(dom_ts_1.ICONS.moon), (0, dom_ts_1.h)('span'));
sleepChip.addEventListener('click', (e) => {
    e.stopPropagation();
    sleep.set('off');
});
function renderSleepChip() {
    const left = sleep.left();
    const on = sleep.state.mode !== 'off';
    sleepChip.hidden = !on;
    if (!on)
        return;
    const label = sleep.state.mode === 'track' ? 'End of song' : left === null ? '' : (0, sleep_ts_1.formatLeft)(left);
    sleepChip.querySelector('span').textContent = label;
    const what = sleep.state.mode === 'track' ? 'Pausing when this song ends.' : `Pausing in ${label}.`;
    sleepChip.title = `Sleep timer: ${what} Click to cancel.`;
    sleepChip.setAttribute('aria-label', `Sleep timer on. ${what} Cancel`);
}
window.setInterval(() => sleep.state.mode === 'timer' && renderSleepChip(), 15_000);
function dockButton(cls, label, path, run) {
    const b = (0, dom_ts_1.h)('button', { class: `frst-dock-btn ${cls}`, type: 'button', title: label, 'aria-label': label }, (0, dom_ts_1.icon)(path));
    b.addEventListener('click', (e) => {
        e.stopPropagation();
        run();
    });
    return b;
}
function ensureDockButtons() {
    const host = document.querySelector('ytmusic-player-bar .right-controls-buttons');
    if (!host || host.querySelector('.frst-room-btn'))
        return;
    host.append(practice.loopChip, practice.speedChip, sleepChip, dockButton('frst-lyrics-btn', 'Lyrics', dom_ts_1.ICONS.lyrics, () => openRoom('lyrics')), ...(mini_ts_1.MiniPlayer.supported ? [dockButton('frst-mini-btn', `Mini player (${(0, commands_ts_1.altShift)('M')})`, dom_ts_1.ICONS.mini, () => toggleMini())] : []), dockButton('frst-room-btn', `Listening Room (${(0, commands_ts_1.altShift)('L')})`, dom_ts_1.ICONS.room, () => room.toggle()));
    document.querySelector('ytmusic-player-bar')?.append(practice.marks);
}
function setSpeed(rate) {
    practice.setSpeed(rate);
    hud.show(rate === 1 ? 'Normal speed' : `Speed ${(0, practice_ts_1.formatSpeed)(rate)}`, { icon: dom_ts_1.ICONS.speed });
}
function markLoop() {
    if (!track || track.ad)
        return;
    practice.mark();
    const { a, b } = practice.loop;
    hud.show(a === null ? 'Section off' : b === null ? `Section starts here. Press ${(0, commands_ts_1.altShift)('R')} at its end.` : 'Repeating this section', { icon: dom_ts_1.ICONS.loop });
}
function toggleMini() {
    if (!settings.enabled)
        return;
    mini.toggle().catch((err) => console.warn('Frost: the mini player could not open', err));
}
let tabView = null;
function syncLyricsTab() {
    const tab = document.querySelector('ytmusic-player-page #tab-renderer[page-type="MUSIC_PAGE_TYPE_TRACK_LYRICS"]');
    const kind = lyrics.state.kind;
    const want = !!tab && settings.enabled && settings.lyrics && (kind === 'synced' || kind === 'plain');
    for (const el of document.querySelectorAll('.frst-lyrics-host'))
        if (el !== tab || !want)
            el.classList.remove('frst-lyrics-host');
    if (!want) {
        tabView?.el.remove();
        return;
    }
    tabView ??= new lyrics_ts_1.LyricsView(lyrics, saveReadings);
    tab.classList.add('frst-lyrics-host');
    if (tabView.el.parentElement !== tab)
        tab.prepend(tabView.el);
}
lyrics.subscribe(() => syncLyricsTab());
let lastNotified = '';
function maybeNotify(t) {
    if (!settings.enabled || !settings.notify || !t?.title || !t.art || t.ad)
        return;
    const key = `${t.title}\u0000${t.artist}`;
    if (key === lastNotified)
        return;
    lastNotified = key;
    if (mini.isOpen || (!document.hidden && document.hasFocus()))
        return;
    void tell({ type: player_ts_1.MSG.notify, notice: { title: t.title, artist: t.artist, art: (0, art_ts_1.artAtSize)(t.art, 160) } }, 'send the song notification');
}
function run(c) {
    switch (c.do) {
        case 'toggle':
            return (0, track_ts_1.press)('play');
        case 'prev':
            return (0, track_ts_1.press)('prev');
        case 'next':
            return (0, track_ts_1.press)('next');
        case 'like':
            return (0, track_ts_1.like)();
        case 'loop':
            return markLoop();
        case 'seek':
            return (0, track_ts_1.seek)(c.to);
        case 'speed':
            return setSpeed(c.to);
        case 'sleep':
            return sleep.set(c.choice);
    }
}
function playerState() {
    const m = (0, track_ts_1.media)();
    return {
        title: track?.title ?? '',
        artist: track?.artist ?? '',
        art: track?.art ?? null,
        playing: (0, track_ts_1.isPlaying)(),
        time: m?.currentTime ?? 0,
        duration: (0, track_ts_1.songLength)(),
        liked: track ? (0, track_ts_1.likeState)() : null,
        speed: practice.speed,
        sleep: sleep.state,
        sleepLeft: sleep.left(),
    };
}
function watchPage() {
    const sync = () => {
        const layout = document.querySelector('ytmusic-app-layout');
        root.classList.toggle('frst-page-open', !!layout?.hasAttribute('player-page-open'));
    };
    const layout = document.querySelector('ytmusic-app-layout');
    if (!layout)
        return void window.setTimeout(watchPage, 500);
    new MutationObserver(sync).observe(layout, { attributes: true, attributeFilter: ['player-page-open'] });
    sync();
}
function watchLyricsTab() {
    const tab = document.querySelector('ytmusic-player-page #tab-renderer');
    if (!tab)
        return void window.setTimeout(watchLyricsTab, 1000);
    new MutationObserver(() => syncLyricsTab()).observe(tab, { attributes: true, attributeFilter: ['page-type'] });
}
let shownKey;
function onBar() {
    ensureDockButtons();
    syncLyricsTab();
    room.likeState();
    const t = (0, track_ts_1.readTrack)();
    const key = t?.key ?? null;
    if (key === shownKey)
        return;
    shownKey = key;
    track = t;
    backdrop.set(t?.art ?? null);
    practice.setTrack(t ? `${t.title}\u0000${t.artist}` : '');
    room.update(t);
    mini.update(t);
    lyrics.setTrack(t);
    maybeNotify(t);
    recorder.setTrack(t);
    void loadSeeds(t?.art ?? null);
    publishNow();
    warmNextCover();
}
function warmNextCover() {
    window.setTimeout(() => {
        const { items, current } = (0, track_ts_1.readQueue)();
        const art = current >= 0 ? items[current + 1]?.art : null;
        if (!art)
            return;
        new Image().src = (0, art_ts_1.artAtSize)(art, 226);
        if (settings.theme === 'cover' && !seedCache.has((0, art_ts_1.artAtSize)(art, 120)))
            void loadSeeds(art);
    }, 4000);
}
function onKey(e) {
    lastKey = performance.now();
    if (!settings.enabled)
        return;
    const take = () => {
        e.preventDefault();
        e.stopPropagation();
    };
    if ((commands_ts_1.isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyK') {
        take();
        return commands.toggle();
    }
    if ((0, dom_ts_1.isTypingTarget)(e.target) || !e.altKey || !e.shiftKey || e.metaKey || e.ctrlKey)
        return;
    const keys = {
        KeyR: markLoop,
        Comma: () => setSpeed((0, practice_ts_1.stepSpeed)(practice.speed, -1)),
        Period: () => setSpeed((0, practice_ts_1.stepSpeed)(practice.speed, 1)),
        ...(mini_ts_1.MiniPlayer.supported ? { KeyM: toggleMini } : {}),
    };
    if (!keys[e.code])
        return;
    take();
    keys[e.code]();
}
let lastKey = -Infinity;
function watchVolume() {
    document.addEventListener('volumechange', () => {
        const m = (0, track_ts_1.media)();
        if (!m || !settings.enabled || performance.now() - lastKey > 300)
            return;
        const level = m.muted ? 0 : m.volume;
        hud.show(m.muted ? 'Muted' : `Volume ${Math.round(level * 100)}%`, { icon: dom_ts_1.ICONS.volume, level });
    }, true);
}
async function boot() {
    settings = await (0, settings_ts_1.loadSettings)().catch((err) => {
        console.warn('Frost: could not load settings, using defaults', err);
        return { ...settings_ts_1.DEFAULTS };
    });
    applySettings();
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'sync' || !changes[settings_ts_1.SETTINGS_KEY])
            return;
        const next = (0, settings_ts_1.sanitize)(changes[settings_ts_1.SETTINGS_KEY].newValue);
        if (JSON.stringify(next) === JSON.stringify(settings))
            return;
        settings = next;
        applySettings();
    });
    chrome.runtime.onMessage.addListener((msg, sender, reply) => {
        if (sender.id !== chrome.runtime.id)
            return;
        if (msg?.type === player_ts_1.MSG.room) {
            if (settings.enabled)
                room.toggle();
            reply({ ok: settings.enabled });
        }
        else if (msg?.type === player_ts_1.MSG.commands) {
            if (settings.enabled)
                commands.open();
            reply({ ok: settings.enabled });
        }
        else if (msg?.type === player_ts_1.MSG.state) {
            reply(playerState());
        }
        else if (msg?.type === player_ts_1.MSG.control) {
            const c = (0, player_ts_1.parseControl)(msg.control);
            if (c)
                run(c);
            window.setTimeout(() => reply({ ok: !!c, state: playerState() }), 150);
            return true;
        }
    });
    document.addEventListener('keydown', onKey, true);
    watchVolume();
    const start = () => {
        document.body.prepend(backdrop.el);
        document.body.append(caption.el);
        (0, dock_extras_ts_1.watchPeek)(() => settings.enabled);
        watchPage();
        (0, track_ts_1.watchBar)(onBar);
        for (const e of ['play', 'pause', 'emptied'])
            document.addEventListener(e, () => root.classList.toggle('frst-playing', (0, track_ts_1.isPlaying)()), true);
        root.classList.toggle('frst-playing', (0, track_ts_1.isPlaying)());
        watchLyricsTab();
    };
    if (document.body)
        start();
    else
        document.addEventListener('DOMContentLoaded', start, { once: true });
}
void boot();

},
"shared/settings.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NOW_KEY = exports.SETTINGS_KEY = exports.DEFAULTS = void 0;
exports.sanitize = sanitize;
exports.loadSettings = loadSettings;
exports.saveSettings = saveSettings;
const themes_ts_1 = __r("shared/themes.ts");
exports.DEFAULTS = {
    enabled: true,
    theme: 'cover',
    custom: themes_ts_1.DEFAULT_CUSTOM,
    accent: 'theme',
    glass: 'regular',
    covers: 'tilt',
    type: 'system',
    backdrop: true,
    backdropStrength: 60,
    motion: true,
    hideUpsell: false,
    lyrics: true,
    lyricsSize: 'medium',
    caption: true,
    romanize: false,
    translate: false,
    appearance: 'dark',
    visualizer: false,
    notify: false,
    replay: true,
};
exports.SETTINGS_KEY = 'frost:settings';
exports.NOW_KEY = 'frost:now';
const oneOf = (v, options, fallback) => typeof v === 'string' && options.includes(v) ? v : fallback;
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const whole = (v, max, fallback) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(0, v))) : fallback);
function sanitize(raw) {
    const r = (raw && typeof raw === 'object' ? raw : {});
    const c = (r.custom && typeof r.custom === 'object' ? r.custom : {});
    return {
        enabled: bool(r.enabled, exports.DEFAULTS.enabled),
        theme: oneOf(r.theme, themes_ts_1.THEMES.map((t) => t.id), exports.DEFAULTS.theme),
        custom: { hue: whole(c.hue, 359, themes_ts_1.DEFAULT_CUSTOM.hue), depth: whole(c.depth, 100, themes_ts_1.DEFAULT_CUSTOM.depth), accent: whole(c.accent, 359, themes_ts_1.DEFAULT_CUSTOM.accent) },
        accent: oneOf(r.accent, ['theme', ...Object.keys(themes_ts_1.ACCENTS)], exports.DEFAULTS.accent),
        glass: oneOf(r.glass, ['off', 'regular', 'clear'], exports.DEFAULTS.glass),
        covers: oneOf(r.covers, ['flat', 'tilt', 'vinyl'], exports.DEFAULTS.covers),
        type: oneOf(r.type, ['system', 'editorial', 'youtube'], exports.DEFAULTS.type),
        backdrop: bool(r.backdrop, exports.DEFAULTS.backdrop),
        backdropStrength: whole(r.backdropStrength, 100, exports.DEFAULTS.backdropStrength),
        motion: bool(r.motion, exports.DEFAULTS.motion),
        hideUpsell: bool(r.hideUpsell, exports.DEFAULTS.hideUpsell),
        lyrics: bool(r.lyrics, exports.DEFAULTS.lyrics),
        lyricsSize: oneOf(r.lyricsSize, ['small', 'medium', 'large'], exports.DEFAULTS.lyricsSize),
        caption: bool(r.caption, exports.DEFAULTS.caption),
        romanize: bool(r.romanize, exports.DEFAULTS.romanize),
        translate: bool(r.translate, exports.DEFAULTS.translate),
        appearance: oneOf(r.appearance, ['dark', 'light', 'auto'], exports.DEFAULTS.appearance),
        visualizer: bool(r.visualizer, exports.DEFAULTS.visualizer),
        notify: bool(r.notify, exports.DEFAULTS.notify),
        replay: bool(r.replay, exports.DEFAULTS.replay),
    };
}
async function loadSettings() {
    const got = await chrome.storage.sync.get(exports.SETTINGS_KEY);
    return sanitize(got[exports.SETTINGS_KEY]);
}
async function saveSettings(s) {
    await chrome.storage.sync.set({ [exports.SETTINGS_KEY]: sanitize(s) });
}

},
"shared/themes.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isLightPalette = exports.PALETTE_KEYS = exports.ACCENTS = exports.chosenTheme = exports.DEFAULT_CUSTOM = exports.THEMES = void 0;
exports.resolveMode = resolveMode;
exports.themeById = themeById;
exports.staticPalette = staticPalette;
exports.coverPalette = coverPalette;
exports.paletteToCss = paletteToCss;
const color_ts_1 = __r("shared/color.ts");
function resolveMode(appearance, systemDark) {
    return appearance === 'auto' ? (systemDark ? 'dark' : 'light') : appearance;
}
exports.THEMES = [
    {
        id: 'cover',
        name: 'Cover',
        blurb: 'Takes its colours from the song that is playing',
        bg: { h: 230, s: 0.2, l: 0.075 },
        accent: '#9db4ff',
        ink: { h: 230, s: 0.1 },
    },
    {
        id: 'macos',
        name: 'macOS',
        blurb: 'The system window, sidebar vibrancy and system blue',
        bg: { h: 0, s: 0, l: 0.118 },
        accent: '#0a84ff',
        ink: { h: 0, s: 0 },
    },
    {
        id: 'nocturne',
        name: 'Nocturne',
        blurb: 'Ink-blue night with a periwinkle accent',
        bg: { h: 232, s: 0.3, l: 0.075 },
        accent: '#9db4ff',
        ink: { h: 230, s: 0.18 },
    },
    {
        id: 'ember',
        name: 'Ember',
        blurb: 'Oxblood and amber, like a valve amp warming up',
        bg: { h: 8, s: 0.32, l: 0.07 },
        accent: '#ffb65c',
        ink: { h: 25, s: 0.22 },
    },
    {
        id: 'tidepool',
        name: 'Tidepool',
        blurb: 'Deep teal with sea-glass highlights',
        bg: { h: 192, s: 0.4, l: 0.065 },
        accent: '#6ce0cf',
        ink: { h: 185, s: 0.16 },
    },
    {
        id: 'aurora',
        name: 'Aurora',
        blurb: 'Plum dusk with a violet glow',
        bg: { h: 285, s: 0.28, l: 0.075 },
        accent: '#d7a6ff',
        ink: { h: 285, s: 0.14 },
    },
    {
        id: 'onyx',
        name: 'Onyx',
        blurb: 'True black, easy on an OLED screen, with a silver accent',
        bg: { h: 0, s: 0, l: 0 },
        accent: '#d6d8de',
        ink: { h: 220, s: 0.04 },
    },
    {
        id: 'custom',
        name: 'Yours',
        blurb: 'Your own colours. Text stays readable whatever you pick',
        bg: { h: 262, s: 0.3, l: 0.075 },
        accent: '#ffb38a',
        ink: { h: 262, s: 0.12 },
    },
];
exports.DEFAULT_CUSTOM = { hue: 262, depth: 60, accent: 21 };
function customTheme(c) {
    const s = (c.depth / 100) * 0.55;
    return { ...themeById('custom'), bg: { h: c.hue, s, l: 0.08 }, accent: (0, color_ts_1.toHex)((0, color_ts_1.hslToRgb)({ h: c.accent, s: 0.9, l: 0.76 })), ink: { h: c.hue, s: s * 0.4 } };
}
const chosenTheme = (id, custom) => (id === 'custom' ? customTheme(custom) : themeById(id));
exports.chosenTheme = chosenTheme;
exports.ACCENTS = {
    blue: '#0a84ff',
    purple: '#bf5af2',
    pink: '#ff375f',
    red: '#ff453a',
    orange: '#ff9f0a',
    yellow: '#ffd60a',
    green: '#32d74b',
    graphite: '#98989d',
};
function themeById(id) {
    return exports.THEMES.find((t) => t.id === id) ?? exports.THEMES[0];
}
function lightBg(bg) {
    return bg.s < 0.02 ? { h: bg.h, s: 0, l: 0.925 } : { h: bg.h, s: Math.min(bg.s, 0.4) * 0.5, l: 0.95 };
}
function build(dark, accentRgb, ink, mode) {
    const light = mode === 'light';
    const bg = light ? lightBg(dark) : dark;
    const bgRgb = (0, color_ts_1.hslToRgb)(bg);
    const accent = (0, color_ts_1.hslToRgb)((0, color_ts_1.pushToContrast)((0, color_ts_1.rgbToHsl)(accentRgb), bgRgb, 4.5));
    const surfaceL = light ? Math.min(0.985, bg.l + 0.03) : bg.l + 0.045;
    const raisedL = light ? 1 : bg.l + 0.09;
    const inkRgb = (l) => (0, color_ts_1.hslToRgb)({ h: ink.h, s: ink.s, l });
    const onAccent = (0.2126 * accent[0] + 0.7152 * accent[1] + 0.0722 * accent[2]) / 255 > 0.6 ? '#0b0b10' : '#ffffff';
    return {
        bg: (0, color_ts_1.toHex)(bgRgb),
        surface: (0, color_ts_1.toHex)((0, color_ts_1.hslToRgb)({ ...bg, l: surfaceL })),
        raised: (0, color_ts_1.toHex)((0, color_ts_1.hslToRgb)({ ...bg, l: raisedL })),
        text: light ? (0, color_ts_1.rgba)(inkRgb(0.08), 0.9) : (0, color_ts_1.rgba)(inkRgb(0.97), 0.92),
        text2: light ? (0, color_ts_1.rgba)(inkRgb(0.14), 0.68) : (0, color_ts_1.rgba)(inkRgb(0.9), 0.66),
        text3: light ? (0, color_ts_1.rgba)(inkRgb(0.18), 0.56) : (0, color_ts_1.rgba)(inkRgb(0.85), 0.47),
        sep: light ? (0, color_ts_1.rgba)(inkRgb(0.12), 0.12) : (0, color_ts_1.rgba)(inkRgb(0.9), 0.1),
        accent: (0, color_ts_1.toHex)(accent),
        onAccent,
        glow: (0, color_ts_1.rgba)(accent, light ? 0.32 : 0.45),
    };
}
function staticPalette(theme, accent, mode = 'dark') {
    const hex = accent === 'theme' ? theme.accent : exports.ACCENTS[accent];
    return build(theme.bg, (0, color_ts_1.fromHex)(hex), theme.ink, mode);
}
function coverPalette(seeds, accent, mode = 'dark') {
    const dom = (0, color_ts_1.rgbToHsl)(seeds.dominant);
    const grey = dom.s < 0.1 && !seeds.vibrant;
    const bg = { h: dom.h, s: grey ? 0.04 : (0, color_ts_1.clamp)(dom.s, 0.12, 0.38) * 0.9, l: 0.075 };
    const ink = { h: dom.h, s: grey ? 0.02 : 0.12 };
    let accentRgb;
    if (accent !== 'theme')
        accentRgb = (0, color_ts_1.fromHex)(exports.ACCENTS[accent]);
    else if (seeds.vibrant) {
        const v = (0, color_ts_1.rgbToHsl)(seeds.vibrant);
        accentRgb = (0, color_ts_1.hslToRgb)({ h: v.h, s: (0, color_ts_1.clamp)(v.s, 0.5, 0.9), l: (0, color_ts_1.clamp)(v.l, 0.6, 0.78) });
    }
    else if (!grey)
        accentRgb = (0, color_ts_1.hslToRgb)({ h: dom.h, s: (0, color_ts_1.clamp)(dom.s + 0.2, 0.35, 0.7), l: 0.72 });
    else
        accentRgb = (0, color_ts_1.hslToRgb)({ h: dom.h, s: 0.06, l: 0.84 });
    return build(bg, accentRgb, ink, mode);
}
exports.PALETTE_KEYS = [
    'bg',
    'surface',
    'raised',
    'text',
    'text2',
    'text3',
    'sep',
    'accent',
    'onAccent',
    'glow',
];
const isLightPalette = (p) => parseInt(p.bg.slice(1, 3), 16) > 128;
exports.isLightPalette = isLightPalette;
function paletteToCss(p) {
    const out = {};
    for (const k of exports.PALETTE_KEYS)
        out[`--frst-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`] = p[k];
    return out;
}

},
"shared/shortcuts.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.caps = exports.miniShortcuts = exports.roomShortcuts = exports.pageShortcuts = void 0;
exports.parseGlobals = parseGlobals;
const chord = (mac, key) => (mac ? ['⌥', '⇧', key] : ['Alt', 'Shift', key]);
const pageShortcuts = (mac) => [
    { does: 'Command bar', keys: [[mac ? '⌘' : 'Ctrl', 'K']] },
    { does: 'Listening Room', keys: [chord(mac, 'L')] },
    { does: 'Mini player', keys: [chord(mac, 'M')] },
    { does: 'Repeat a section: start, end, stop', keys: [chord(mac, 'R')] },
    { does: 'Slower or faster', keys: [chord(mac, ','), chord(mac, '.')] },
];
exports.pageShortcuts = pageShortcuts;
const roomShortcuts = (mac) => [
    { does: 'Play or pause', keys: [['Space']] },
    { does: 'Previous or next song', keys: [['←'], ['→']] },
    { does: 'Back or ahead 5 seconds', keys: [[mac ? '⇧' : 'Shift', '←'], [mac ? '⇧' : 'Shift', '→']] },
    { does: 'Lyrics', keys: [['L']] },
    { does: 'Up next', keys: [['Q']] },
    { does: 'Full screen', keys: [['F']] },
    { does: 'This list', keys: [['I']] },
    { does: 'Close', keys: [['Esc']] },
];
exports.roomShortcuts = roomShortcuts;
exports.miniShortcuts = [
    { does: 'Play or pause', keys: [['Space']] },
    { does: 'Previous or next song', keys: [['←'], ['→']] },
];
const caps = (shortcut) => (shortcut.includes('+') && shortcut.length > 1 ? shortcut.split('+') : [...shortcut.matchAll(/[⌘⌥⇧⌃]|[^⌘⌥⇧⌃]+/gu)].map((m) => m[0]));
exports.caps = caps;
function parseGlobals(v) {
    if (!Array.isArray(v))
        return [];
    return v.filter((s) => !!s && typeof s === 'object' && typeof s.does === 'string' && typeof s.keys === 'string');
}

},
"content/backdrop.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Backdrop = void 0;
const art_ts_1 = __r("shared/art.ts");
const dom_ts_1 = __r("content/dom.ts");
const SIZE = 72;
const BLUR = 9;
class Backdrop {
    el;
    layers = [this.layer(), this.layer()];
    shown = 0;
    art = null;
    constructor(attrs) {
        this.el = (0, dom_ts_1.h)('div', { ...attrs, 'aria-hidden': 'true' }, ...this.layers);
    }
    layer() {
        return (0, dom_ts_1.h)('canvas', { class: 'frst-bd-layer', width: SIZE, height: SIZE });
    }
    set(art) {
        if (art === this.art)
            return;
        this.art = art;
        const next = this.layers[1 - this.shown];
        const prev = this.layers[this.shown];
        if (!art) {
            prev.classList.remove('is-shown');
            return;
        }
        const img = new Image();
        img.onload = () => {
            if (this.art !== art)
                return;
            const g = next.getContext('2d');
            if (!g)
                return;
            g.clearRect(0, 0, SIZE, SIZE);
            g.filter = `blur(${BLUR}px) saturate(1.5)`;
            const over = BLUR * 2;
            g.drawImage(img, -over, -over, SIZE + over * 2, SIZE + over * 2);
            next.classList.add('is-shown');
            prev.classList.remove('is-shown');
            this.shown = 1 - this.shown;
        };
        img.onerror = () => {
            if (this.art === art)
                prev.classList.remove('is-shown');
        };
        img.src = (0, art_ts_1.artAtSize)(art, 226);
    }
}
exports.Backdrop = Backdrop;

},
"content/dom.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ICONS = void 0;
exports.h = h;
exports.icon = icon;
exports.holdFocus = holdFocus;
exports.arrowKeys = arrowKeys;
exports.isTypingTarget = isTypingTarget;
exports.cssUrl = cssUrl;
function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === false)
            continue;
        el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children)
        if (c != null)
            el.append(c);
    return el;
}
const SVG_NS = 'http://www.w3.org/2000/svg';
function icon(...paths) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'currentColor');
    for (const d of paths) {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        svg.append(p);
    }
    return svg;
}
exports.ICONS = {
    play: 'M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z',
    pause: 'M7 5h3.2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm6.8 0H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3.2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    prev: 'M6 5.5h2v13H6zM19 6.1v11.8a.9.9 0 0 1-1.38.76L9.3 13.3a1.5 1.5 0 0 1 0-2.6l8.32-5.36A.9.9 0 0 1 19 6.1Z',
    next: 'M16 5.5h2v13h-2zM5 6.1v11.8a.9.9 0 0 0 1.38.76l8.32-5.36a1.5 1.5 0 0 0 0-2.6L6.38 5.34A.9.9 0 0 0 5 6.1Z',
    like: 'M9 21h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.58 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2zM9 9l4.34-4.34L12 10h9v2l-3 7H9V9zM1 9h4v12H1z',
    liked: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
    lyrics: 'M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6A1.1 1.1 0 0 1 4 18.76V5.5ZM7.5 7a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9Zm0 3.5a1 1 0 1 0 0 2h5.5a1 1 0 1 0 0-2H7.5Z',
    mini: 'M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v4.25a1 1 0 1 1-2 0V6.5a.5.5 0 0 0-.5-.5h-13a.5.5 0 0 0-.5.5v11c0 .28.22.5.5.5H9a1 1 0 1 1 0 2H5.5A2.5 2.5 0 0 1 3 17.5v-11ZM13 14.5a1.5 1.5 0 0 1 1.5-1.5h5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-4Z',
    moon: 'M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z',
    info: 'M12 10.2a1.1 1.1 0 0 1 1.1 1.1v5.6a1.1 1.1 0 0 1-2.2 0v-5.6a1.1 1.1 0 0 1 1.1-1.1Zm0-4.5a1.45 1.45 0 1 1 0 2.9 1.45 1.45 0 0 1 0-2.9Z',
    close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z',
    room: 'M3 6.5A2.5 2.5 0 0 1 5.5 4h7A2.5 2.5 0 0 1 15 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 3 17.5v-11Zm2.5-.5a.5.5 0 0 0-.5.5v11c0 .28.22.5.5.5h7a.5.5 0 0 0 .5-.5v-11a.5.5 0 0 0-.5-.5h-7ZM16.5 6.6a6 6 0 0 1 0 10.8v-2.3a4 4 0 0 0 0-6.2V6.6Zm0 3.9a1.5 1.5 0 0 1 0 3v-3Z',
    search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    loop: 'M4 6h2v12H4zM18 6h2v12h-2zM8 11h4.7l-1.6-1.6L12.5 8l4 4-4 4-1.4-1.4 1.6-1.6H8z',
    speed: 'M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z',
    expand: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
    shrink: 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z',
    queue: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
    translate: 'M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z',
    repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
    shuffle: 'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
    go: 'm12 4-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
    theme: 'M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
    replay: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z',
    volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
    reload: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
};
function holdFocus(root) {
    const held = [...document.body.children].filter((el) => el instanceof HTMLElement && el !== root && !el.inert && !el.hasAttribute('data-frst-over') && !/^(SCRIPT|STYLE)$/.test(el.tagName));
    for (const el of held)
        el.inert = true;
    return () => {
        for (const el of held)
            el.inert = false;
    };
}
function arrowKeys(group) {
    group.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
            return;
        const items = [...group.querySelectorAll('[role="radio"]')];
        const i = items.indexOf(document.activeElement);
        if (i < 0)
            return;
        e.preventDefault();
        const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
        const next = items[(i + step + items.length) % items.length];
        next.focus();
        next.click();
    });
}
function isTypingTarget(t) {
    if (!(t instanceof HTMLElement))
        return false;
    return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
}
function cssUrl(url) {
    return `url("${url.replace(/["\\\n]/g, (c) => encodeURIComponent(c))}")`;
}

},
"content/command-bar.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandBar = void 0;
const art_ts_1 = __r("shared/art.ts");
const match_ts_1 = __r("shared/match.ts");
const dom_ts_1 = __r("content/dom.ts");
const MAX = 8;
class CommandBar {
    list;
    fallback;
    input = (0, dom_ts_1.h)('input', {
        type: 'text',
        class: 'frst-cmd-input',
        placeholder: 'Search the queue, or do something…',
        autocomplete: 'off',
        spellcheck: 'false',
        role: 'combobox',
        'aria-expanded': 'true',
        'aria-controls': 'frst-cmd-list',
        'aria-autocomplete': 'list',
        'aria-label': 'Search the queue and commands',
    });
    results = (0, dom_ts_1.h)('div', { id: 'frst-cmd-list', class: 'frst-cmd-list', role: 'listbox', 'aria-label': 'Results' });
    el = (0, dom_ts_1.h)('div', { id: 'frst-cmd', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Frost command bar', hidden: true }, (0, dom_ts_1.h)('div', { class: 'frst-cmd-sheet' }, this.input, this.results));
    commands = [];
    found = [];
    at = 0;
    release = null;
    before = null;
    constructor(list, fallback) {
        this.list = list;
        this.fallback = fallback;
        this.input.addEventListener('input', () => this.search());
        this.el.addEventListener('pointerdown', (e) => {
            if (e.target === this.el)
                this.close();
        });
        this.el.addEventListener('keydown', (e) => this.onKey(e));
    }
    get isOpen() {
        return this.release !== null;
    }
    toggle() {
        if (this.isOpen)
            this.close();
        else
            this.open();
    }
    open() {
        if (this.isOpen)
            return;
        document.body.append(this.el);
        this.before = document.activeElement;
        this.release = (0, dom_ts_1.holdFocus)(this.el);
        this.commands = this.list();
        this.input.value = '';
        this.el.hidden = false;
        this.search();
        this.input.focus();
    }
    close() {
        this.release?.();
        this.release = null;
        this.el.hidden = true;
        if (this.before instanceof HTMLElement)
            this.before.focus({ preventScroll: true });
    }
    search() {
        const q = this.input.value.trim();
        this.found = q ? [...(0, match_ts_1.rank)(q, this.commands, MAX - 1), this.fallback(q)] : this.commands.filter((c) => c.upfront);
        this.at = 0;
        this.render(!q);
    }
    render(grouped) {
        const nodes = [];
        let section = '';
        this.found.forEach((c, i) => {
            if (grouped && c.section !== section) {
                section = c.section;
                nodes.push((0, dom_ts_1.h)('div', { class: 'frst-cmd-section', role: 'presentation' }, section));
            }
            const face = (0, dom_ts_1.h)('span', { class: 'frst-cmd-face', 'aria-hidden': 'true' });
            if (c.art) {
                const img = (0, dom_ts_1.h)('img', { alt: '', decoding: 'async' });
                img.src = (0, art_ts_1.artAtSize)(c.art, 80);
                face.append(img);
            }
            else if (c.icon)
                face.append((0, dom_ts_1.icon)(c.icon));
            const row = (0, dom_ts_1.h)('div', { class: 'frst-cmd-row', role: 'option', id: `frst-cmd-${i}`, 'aria-selected': 'false' }, face, (0, dom_ts_1.h)('span', { class: 'frst-cmd-title' }, c.title), c.detail ? (0, dom_ts_1.h)('span', { class: 'frst-cmd-detail' }, c.detail) : null, c.keys ? (0, dom_ts_1.h)('kbd', {}, c.keys) : null);
            row.addEventListener('pointermove', () => this.at !== i && this.select(i, false));
            row.addEventListener('click', () => this.run(i));
            nodes.push(row);
        });
        this.results.replaceChildren(...nodes);
        this.select(0, true);
    }
    select(i, scroll) {
        this.at = i;
        const rows = this.results.querySelectorAll('.frst-cmd-row');
        rows.forEach((r, k) => r.setAttribute('aria-selected', String(k === i)));
        if (rows[i])
            this.input.setAttribute('aria-activedescendant', rows[i].id);
        else
            this.input.removeAttribute('aria-activedescendant');
        if (scroll)
            rows[i]?.scrollIntoView({ block: 'nearest' });
    }
    run(i) {
        const c = this.found[i];
        if (!c)
            return;
        this.close();
        c.run();
    }
    onKey(e) {
        e.stopPropagation();
        const n = this.found.length;
        const act = {
            Escape: () => this.close(),
            Enter: () => this.run(this.at),
            ArrowDown: () => n && this.select((this.at + 1) % n, true),
            ArrowUp: () => n && this.select((this.at - 1 + n) % n, true),
            Tab: () => n && this.select((this.at + (e.shiftKey ? -1 : 1) + n) % n, true),
        };
        if (e.isComposing || !act[e.key])
            return;
        e.preventDefault();
        act[e.key]();
    }
}
exports.CommandBar = CommandBar;

},
"shared/match.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.score = score;
exports.rank = rank;
const plain = (s) => s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .trim();
function score(query, text) {
    const q = plain(query);
    const t = plain(text);
    if (!q || !t)
        return 0;
    const brief = 20 / (20 + t.length);
    if (t === q)
        return 10;
    if (t.startsWith(q))
        return 8 + brief;
    const words = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (words.some((w) => w.startsWith(q)))
        return 6 + brief;
    const parts = q.split(/\s+/);
    if (parts.length > 1 && parts.every((p) => words.some((w) => w.startsWith(p))))
        return 5 + brief;
    if (t.includes(q))
        return 4 + brief;
    if (q.length > 1 && words.map((w) => w[0]).join('').startsWith(q))
        return 3 + brief;
    return 0;
}
function rank(query, items, limit) {
    return items
        .map((item, i) => ({ item, i, s: Math.max(score(query, item.title), score(query, item.also ?? '') * 0.8) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || a.i - b.i)
        .slice(0, limit)
        .map((x) => x.item);
}

},
"content/commands.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.altShift = exports.isMac = void 0;
exports.searchFor = searchFor;
exports.buildCommands = buildCommands;
const practice_ts_1 = __r("shared/practice.ts");
const sleep_ts_1 = __r("shared/sleep.ts");
const themes_ts_1 = __r("shared/themes.ts");
const dom_ts_1 = __r("content/dom.ts");
const track_ts_1 = __r("content/track.ts");
exports.isMac = /Mac/i.test(navigator.platform);
const altShift = (key) => (exports.isMac ? `⌥⇧${key}` : `Alt+Shift+${key}`);
exports.altShift = altShift;
const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
function pressAndSay(selector, hud, name, face) {
    const b = document.querySelector(`ytmusic-player-bar ${selector}`);
    if (!b)
        return hud.show(`${name} isn’t available right now`);
    b.click();
    window.setTimeout(() => hud.show(b.getAttribute('title') || b.getAttribute('aria-label') || name, { icon: face }), 120);
}
function places() {
    const seen = new Set();
    const out = [];
    for (const el of document.querySelectorAll('ytmusic-guide-entry-renderer')) {
        const title = text(el.querySelector('.title'));
        const link = el.querySelector('#endpoint, a[href], tp-yt-paper-item');
        if (!title || !link || seen.has(title))
            continue;
        seen.add(title);
        out.push({ title: `Go to ${title}`, also: title, section: 'Go to', icon: dom_ts_1.ICONS.go, run: () => link.click() });
    }
    return out;
}
function searchFor(query) {
    return {
        title: `Search YouTube Music for “${query}”`,
        section: 'Search',
        icon: dom_ts_1.ICONS.search,
        run: () => {
            const input = document.querySelector('ytmusic-search-box input');
            if (!input)
                return;
            input.focus();
            input.value = query;
            input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        },
    };
}
const SLEEP_TITLES = { off: 'Turn off the sleep timer', track: 'Sleep when this song ends' };
function buildCommands(r) {
    const { items, current } = (0, track_ts_1.readQueue)();
    const liked = (0, track_ts_1.likeState)();
    const s = r.settings;
    const out = [];
    if (r.track) {
        out.push({ title: (0, track_ts_1.isPlaying)() ? 'Pause' : 'Play', also: 'play pause stop resume', section: 'Now playing', icon: (0, track_ts_1.isPlaying)() ? dom_ts_1.ICONS.pause : dom_ts_1.ICONS.play, detail: r.track.title, upfront: true, run: () => (0, track_ts_1.press)('play') }, { title: 'Next song', also: 'skip', section: 'Now playing', icon: dom_ts_1.ICONS.next, detail: items[current + 1]?.title, upfront: true, run: () => (0, track_ts_1.press)('next') }, { title: 'Previous song', also: 'back', section: 'Now playing', icon: dom_ts_1.ICONS.prev, run: () => (0, track_ts_1.press)('prev') });
        if (liked !== null)
            out.push({
                title: liked ? 'Remove like' : 'Like this song',
                also: 'like heart favourite thumbs up',
                section: 'Now playing',
                icon: liked ? dom_ts_1.ICONS.liked : dom_ts_1.ICONS.like,
                upfront: true,
                run: () => {
                    (0, track_ts_1.like)();
                    r.hud.show(liked ? 'Like removed' : 'Liked', { icon: liked ? dom_ts_1.ICONS.like : dom_ts_1.ICONS.liked });
                },
            });
        out.push({ title: r.looping ? 'Stop repeating this section' : 'Repeat a section', also: 'loop a-b practice', section: 'Now playing', icon: dom_ts_1.ICONS.loop, keys: (0, exports.altShift)('R'), run: () => r.markLoop() }, { title: 'Shuffle the queue', section: 'Now playing', icon: dom_ts_1.ICONS.shuffle, run: () => pressAndSay('.shuffle', r.hud, 'Shuffle', dom_ts_1.ICONS.shuffle) }, { title: 'Change repeat', also: 'loop one all song', section: 'Now playing', icon: dom_ts_1.ICONS.repeat, run: () => pressAndSay('.repeat', r.hud, 'Repeat', dom_ts_1.ICONS.repeat) });
    }
    out.push({ title: 'Listening Room', also: 'full screen cover flow', section: 'Open', icon: dom_ts_1.ICONS.room, keys: (0, exports.altShift)('L'), upfront: true, run: () => r.openRoom() });
    if (s.lyrics)
        out.push({ title: 'Lyrics', also: 'words karaoke sing', section: 'Open', icon: dom_ts_1.ICONS.lyrics, upfront: true, run: () => r.openRoom('lyrics') });
    if (r.toggleMini)
        out.push({ title: 'Mini player', also: 'picture in picture pip floating window', section: 'Open', icon: dom_ts_1.ICONS.mini, keys: (0, exports.altShift)('M'), upfront: true, run: r.toggleMini });
    out.push({ title: 'Frost Replay', also: 'stats history top songs minutes', section: 'Open', icon: dom_ts_1.ICONS.replay, upfront: true, run: () => r.openReplay() });
    out.push({ title: 'Keyboard shortcuts', also: 'keys help hotkeys', section: 'Open', icon: dom_ts_1.ICONS.info, run: () => r.openShortcuts() });
    items.forEach((q, i) => {
        if (i !== current && q.title)
            out.push({ title: q.title, also: q.artist, detail: q.artist, section: 'Up next', art: q.art, icon: dom_ts_1.ICONS.queue, upfront: i > current && i <= current + 3, run: () => (0, track_ts_1.playEntry)(q) });
    });
    out.push(...places());
    for (const t of themes_ts_1.THEMES)
        out.push({ title: `Theme: ${t.name}`, also: `theme colour color ${t.name}`, section: 'Look', icon: dom_ts_1.ICONS.theme, detail: s.theme === t.id ? 'On now' : undefined, run: () => r.change({ theme: t.id }) });
    for (const [id, name] of [
        ['dark', 'Dark'],
        ['light', 'Light'],
        ['auto', 'Follow the system'],
    ])
        out.push({ title: `Appearance: ${name}`, also: `${id} mode`, section: 'Look', icon: dom_ts_1.ICONS.moon, detail: s.appearance === id ? 'On now' : undefined, run: () => r.change({ appearance: id }) });
    for (const [key, name] of [
        ['caption', 'lyric line above the dock'],
        ['romanize', 'lyrics in Latin letters'],
        ['backdrop', 'album backdrop'],
    ])
        out.push({ title: `${s[key] ? 'Hide' : 'Show'} ${name}`, section: 'Look', icon: key === 'backdrop' ? dom_ts_1.ICONS.theme : dom_ts_1.ICONS.lyrics, run: () => r.change({ [key]: !s[key] }) });
    for (const rate of practice_ts_1.SPEEDS)
        out.push({ title: `Speed ${(0, practice_ts_1.formatSpeed)(rate)}`, also: rate === 1 ? 'normal speed' : rate < 1 ? 'slower' : 'faster', section: 'Speed', icon: dom_ts_1.ICONS.speed, detail: r.speed === rate ? 'On now' : undefined, run: () => r.setSpeed(rate) });
    for (const c of sleep_ts_1.SLEEP_CHOICES)
        if (c !== 'off' || r.sleeping)
            out.push({ title: SLEEP_TITLES[c] ?? `Sleep in ${c} minutes`, also: 'sleep timer stop', section: 'Sleep', icon: dom_ts_1.ICONS.moon, run: () => r.setSleep(c) });
    return out;
}

},
"content/track.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAd = void 0;
exports.readTrack = readTrack;
exports.readQueue = readQueue;
exports.playEntry = playEntry;
exports.watchBar = watchBar;
exports.media = media;
exports.press = press;
exports.likeState = likeState;
exports.like = like;
exports.seek = seek;
exports.songLength = songLength;
exports.isPlaying = isPlaying;
const art_ts_1 = __r("shared/art.ts");
const lyrics_ts_1 = __r("shared/lyrics.ts");
const queue_art_ts_1 = __r("shared/queue-art.ts");
const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const isAd = () => !!document.querySelector('.html5-video-player.ad-showing');
exports.isAd = isAd;
function readTrack() {
    const bar = document.querySelector('ytmusic-player-bar');
    if (!bar)
        return null;
    const title = text(bar.querySelector('.content-info-wrapper .title, .title'));
    const img = bar.querySelector('.thumbnail-image-wrapper img, img.image');
    const art = img?.src && img.src.startsWith('http') ? img.src : null;
    if (!title && !art)
        return null;
    const { artist, album } = (0, art_ts_1.splitByline)(text(bar.querySelector('.content-info-wrapper .byline, .byline')));
    const ad = (0, exports.isAd)();
    return { key: `${title}\u0000${art ?? ''}${ad ? '\u0000ad' : ''}`, title, artist, album, art, ad };
}
function readQueue() {
    document.dispatchEvent(new CustomEvent(queue_art_ts_1.ASK_ART));
    const all = document.querySelectorAll('ytmusic-player-queue ytmusic-player-queue-item');
    const items = [];
    let current = -1;
    for (const el of all) {
        if (el.closest('#counterpart-renderer'))
            continue;
        const art = el.getAttribute(queue_art_ts_1.ART_ATTR) ?? el.querySelector('img')?.src;
        items.push({
            title: text(el.querySelector('.song-title')),
            artist: (0, art_ts_1.splitByline)(text(el.querySelector('.byline'))).artist,
            art: art?.startsWith('http') ? art : null,
            duration: (0, art_ts_1.parseTime)(text(el.querySelector('.duration'))),
            el,
        });
        if (current < 0 && el.hasAttribute('selected'))
            current = items.length - 1;
    }
    return { items, current };
}
function playEntry(q) {
    (q.el.querySelector('ytmusic-play-button-renderer') ?? q.el).click();
}
const SETTLE_MS = 40;
function watchBar(onChange) {
    let bar = null;
    let timer = 0;
    const run = () => {
        timer = 0;
        onChange();
    };
    const soon = () => {
        timer ||= window.setTimeout(run, SETTLE_MS);
    };
    const seen = new MutationObserver(soon);
    const attach = () => {
        const found = document.querySelector('ytmusic-player-bar');
        if (found === bar)
            return;
        bar = found;
        seen.disconnect();
        if (!found)
            return;
        seen.observe(found, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['src', 'like-status'] });
        onChange();
    };
    attach();
    window.setInterval(attach, 1000);
    for (const e of ['loadedmetadata', 'emptied'])
        document.addEventListener(e, soon, true);
}
function media() {
    return document.querySelector('video.html5-main-video, video');
}
function press(which) {
    const sel = { play: '#play-pause-button', prev: '.previous-button', next: '.next-button' }[which];
    document.querySelector(`ytmusic-player-bar ${sel}`)?.click();
}
function likeHost() {
    return document.querySelector('ytmusic-player-bar ytmusic-like-button-renderer');
}
function likeState() {
    const host = likeHost();
    if (!host)
        return null;
    return host.getAttribute('like-status') === 'LIKE';
}
function like() {
    likeHost()?.querySelector('#button-shape-like button, #button-shape-like, .like')?.click();
}
function seek(to) {
    const m = media();
    if (!m || !Number.isFinite(m.duration))
        return;
    m.currentTime = Math.min(Math.max(0, to), m.duration);
}
function songLength() {
    const fromBar = (0, lyrics_ts_1.totalFromTimeInfo)(text(document.querySelector('ytmusic-player-bar .time-info')));
    if (fromBar)
        return fromBar;
    const m = media();
    return m && Number.isFinite(m.duration) ? m.duration : 0;
}
function isPlaying() {
    const m = media();
    return !!m && !m.paused && !m.ended;
}

},
"content/dock-extras.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Caption = void 0;
exports.watchPeek = watchPeek;
const art_ts_1 = __r("shared/art.ts");
const spring_ts_1 = __r("shared/spring.ts");
const dom_ts_1 = __r("content/dom.ts");
const live_line_ts_1 = __r("content/live-line.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const track_ts_1 = __r("content/track.ts");
const STRETCH = (0, spring_ts_1.spring)(230, 24);
class Caption {
    el;
    enabled = false;
    text = '';
    width = 0;
    line;
    constructor(store, onOpen) {
        this.el = (0, dom_ts_1.h)('button', { id: 'frst-caption', type: 'button', title: 'Open lyrics', hidden: true });
        this.line = new live_line_ts_1.LiveLine(store, (now) => this.say(now));
        this.el.append(this.line.el);
        this.el.addEventListener('click', onOpen);
        for (const e of ['play', 'pause', 'ended'])
            document.addEventListener(e, () => this.sync(), true);
    }
    setEnabled(on) {
        this.enabled = on;
        this.line.setOn(on);
        this.sync();
    }
    sync() {
        this.el.hidden = !this.text || !this.enabled || !(0, track_ts_1.isPlaying)();
    }
    say(text) {
        const from = this.el.hidden ? 0 : this.width;
        this.text = text;
        this.sync();
        if (!text)
            return;
        this.el.setAttribute('aria-label', `Lyrics: ${text}. Open lyrics`);
        this.width = this.el.offsetWidth;
        if (from && this.width && from !== this.width && !(0, sung_line_ts_1.calm)())
            this.el.animate({ width: [`${from}px`, `${this.width}px`] }, { duration: STRETCH.ms, easing: STRETCH.easing });
    }
}
exports.Caption = Caption;
function watchPeek(isOn) {
    const card = (0, dom_ts_1.h)('div', { id: 'frst-peek', role: 'tooltip', hidden: true });
    document.body.append(card);
    const nextButton = (t) => (t instanceof Element ? t.closest('ytmusic-player-bar .next-button') : null);
    const show = (btn) => {
        const { items, current } = (0, track_ts_1.readQueue)();
        const next = current >= 0 ? items[current + 1] : undefined;
        if (!isOn() || !next)
            return;
        const img = (0, dom_ts_1.h)('img', { alt: '', decoding: 'async' });
        if (next.art)
            img.src = (0, art_ts_1.artAtSize)(next.art, 120);
        card.replaceChildren(img, (0, dom_ts_1.h)('span', { class: 'frst-peek-text' }, (0, dom_ts_1.h)('small', {}, 'Up next'), (0, dom_ts_1.h)('strong', {}, next.title), (0, dom_ts_1.h)('span', {}, next.artist)));
        const r = btn.getBoundingClientRect();
        card.style.left = `${r.left + r.width / 2}px`;
        card.style.bottom = `${window.innerHeight - r.top + 14}px`;
        card.hidden = false;
    };
    const hide = () => {
        card.hidden = true;
    };
    for (const [on, off] of [
        ['pointerover', 'pointerout'],
        ['focusin', 'focusout'],
    ]) {
        document.addEventListener(on, (e) => {
            const btn = nextButton(e.target);
            if (btn)
                show(btn);
        });
        document.addEventListener(off, (e) => {
            if (nextButton(e.target))
                hide();
        });
    }
    document.addEventListener('click', hide, true);
}

},
"shared/spring.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.springAt = springAt;
exports.spring = spring;
function springAt(t, stiffness, damping) {
    const w = Math.sqrt(stiffness);
    const z = damping / (2 * w);
    if (z >= 1)
        return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
const POINTS = 36;
function spring(stiffness, damping) {
    const w = Math.sqrt(stiffness);
    const seconds = 5.8 / (Math.min(1, damping / (2 * w)) * w);
    const at = Array.from({ length: POINTS - 1 }, (_, i) => Number(springAt((i / (POINTS - 1)) * seconds, stiffness, damping).toFixed(4)));
    return { easing: `linear(${[...at, 1].join(', ')})`, ms: Math.round(seconds * 1000) };
}

},
"content/live-line.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LiveLine = void 0;
const phrase_ts_1 = __r("shared/phrase.ts");
const clock_ts_1 = __r("content/clock.ts");
const dom_ts_1 = __r("content/dom.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const track_ts_1 = __r("content/track.ts");
const STALE = 12;
const OVER = 1.2;
class LiveLine {
    store;
    changed;
    el = (0, dom_ts_1.h)('div', { class: 'frst-live' });
    on = true;
    line = null;
    source = null;
    timer = 0;
    constructor(store, changed = () => { }) {
        this.store = store;
        this.changed = changed;
        (0, clock_ts_1.onSong)(() => this.follow());
        store.subscribe(() => this.follow(true));
    }
    setOn(on) {
        if (on === this.on)
            return;
        this.on = on;
        this.follow();
    }
    follow(anew = false) {
        window.clearTimeout(this.timer);
        const { state } = this.store;
        const phrases = this.on && state.kind === 'synced' ? state.phrases : [];
        const song = this.store.song();
        const i = (0, phrase_ts_1.phraseAt)(phrases, song.t);
        const now = i >= 0 && !this.done(phrases[i], song.t) ? phrases[i] : null;
        if (now !== this.source || anew)
            this.show(now, now && this.wording(now, i), i + 1 < phrases.length ? this.wording(phrases[i + 1], i + 1).text : '');
        const moved = this.line?.follow(song);
        if (!phrases.length || !(0, track_ts_1.isPlaying)())
            return;
        const next = phrases[i + 1];
        const due = next && song.running ? ((next.cue - song.t) / song.rate) * 1000 : clock_ts_1.LOOK;
        this.timer = window.setTimeout(() => this.follow(), Math.max(8, Math.min(due, moved ? clock_ts_1.LOOK_AGAIN : clock_ts_1.LOOK)));
    }
    wording(p, i) {
        const latin = this.store.readings.romanize ? this.store.roman?.[i] : null;
        return latin ? (0, phrase_ts_1.reworded)(p, latin) : p;
    }
    done(p, t) {
        return !p.text || t > (p.end !== null ? p.end + OVER : p.cue + STALE);
    }
    show(source, phrase, next) {
        this.source = source;
        if (phrase && this.line?.phrase.text === phrase.text && this.line.phrase.cue === phrase.cue)
            return;
        if (!phrase && !this.line)
            return this.changed('', next);
        this.leave(this.line?.el ?? null);
        this.line = phrase && new sung_line_ts_1.SungLine(phrase, true);
        if (this.line) {
            this.el.append(this.line.el);
            this.line.perform();
        }
        this.el.classList.toggle('is-empty', !this.line);
        this.changed(phrase?.text ?? '', next);
    }
    leave(old) {
        if (!old)
            return;
        if ((0, sung_line_ts_1.calm)() || !old.offsetWidth)
            return old.remove();
        const [w, high] = [old.offsetWidth + 1, old.offsetHeight];
        Object.assign(old.style, { position: 'absolute', width: `${w}px`, left: `calc(50% - ${w / 2}px)`, top: `calc(50% - ${high / 2}px)` });
        old.setAttribute('aria-hidden', 'true');
        const a = old.animate({ opacity: [1, 0], translate: ['0 0', '0 -0.6em'], filter: ['blur(0)', 'blur(3px)'] }, { duration: 260, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
        a.onfinish = () => old.remove();
    }
}
exports.LiveLine = LiveLine;

},
"shared/phrase.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEAD = void 0;
exports.score = score;
exports.reworded = reworded;
exports.phraseAt = phraseAt;
const lyrics_ts_1 = __r("shared/lyrics.ts");
exports.LEAD = 0.2;
const WORD_LEAD = 0.05;
const HOLD = 0.75;
const LETTER = 0.14;
function score(source) {
    const lines = (0, lyrics_ts_1.withBreaks)(source);
    const cues = [];
    lines.forEach((l, i) => {
        const before = i ? (0, lyrics_ts_1.lineEnd)(lines[i - 1]) : null;
        const early = Math.max(l.time - exports.LEAD, Math.min(l.time, before ?? -Infinity));
        cues.push(Math.max(0, cues.at(-1) ?? 0, early));
    });
    return lines.map((l, i) => {
        const cue = cues[i];
        const length = i + 1 < lines.length ? cues[i + 1] - cue : Infinity;
        const base = { time: l.time, cue, length, end: (0, lyrics_ts_1.lineEnd)(l), text: l.text };
        if (!l.text)
            return { ...base, units: [], timed: false, swell: 0 };
        const timed = l.words ? timedUnits(l, cue, cue + length) : null;
        return timed ? { ...base, units: timed, timed: true, swell: 0 } : { ...base, units: wave(l.text, length), timed: false, swell: swellOf(l.text, length) };
    });
}
function reworded(p, text) {
    if (!p.text || text === p.text)
        return p;
    const said = split(text);
    if (p.timed && said.length === p.units.length)
        return { ...p, text, units: p.units.map((u, i) => ({ ...u, text: said[i], steps: undefined })) };
    return { ...p, text, units: wave(text, p.length), timed: false, swell: swellOf(text, p.length) };
}
function phraseAt(phrases, t) {
    let lo = 0;
    let hi = phrases.length - 1;
    let found = -1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (phrases[mid].cue <= t) {
            found = mid;
            lo = mid + 1;
        }
        else
            hi = mid - 1;
    }
    return found;
}
function split(text) {
    const bySpace = text.match(/\S+\s*/g) ?? [];
    if (!bySpace.some((w) => w.length > 3 && UNSPACED.test(w)) || typeof Intl.Segmenter !== 'function')
        return bySpace;
    const cut = new Intl.Segmenter(undefined, { granularity: 'word' });
    return bySpace.flatMap((w) => {
        if (!UNSPACED.test(w))
            return [w];
        const out = [];
        for (const s of cut.segment(w))
            if (s.isWordLike || !out.length)
                out.push(s.segment);
            else
                out[out.length - 1] += s.segment;
        return out;
    });
}
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u;
const RTL = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u;
function wave(text, length) {
    const words = RTL.test(text) ? [text] : split(text);
    const span = Number.isFinite(length) ? length : 4;
    const len = clamp(span * 0.26, 0.24, 0.85);
    const gap = words.length > 1 ? clamp((Math.min(span * 0.5, 1.5) - len) / (words.length - 1), 0, 0.075) : 0;
    return asides(words).map(({ text: w, aside }, i) => ({ text: w, at: i * gap, len, hold: 0, aside }));
}
function swellOf(text, length) {
    if (!Number.isFinite(length))
        return 0;
    return clamp((Math.min(length, 8) / Math.max(5, [...text].length) - 0.14) / 0.3, 0, 1);
}
function timedUnits(l, cue, until) {
    const parts = l.words;
    if (RTL.test(l.text))
        return null;
    const rel = (t) => Math.max(0, t - cue - WORD_LEAD);
    const words = [];
    let open = null;
    parts.forEach((w, i) => {
        const next = parts[i + 1]?.start;
        const natural = w.start + clamp([...w.text.trim()].length * 0.09, 0.3, 1.2);
        const end = Math.max(w.start + 0.06, w.end ?? next ?? Math.min(natural, Math.max(until, w.start + 0.3)));
        if (/^\s/.test(w.text))
            open = null;
        const pieces = split(w.text.trimStart());
        const letters = pieces.reduce((n, p) => n + p.trim().length, 0);
        let at = w.start;
        for (const p of pieces) {
            const to = at + ((end - w.start) * p.trim().length) / letters;
            if (!open)
                words.push((open = []));
            open.push({ text: p, start: at, end: to });
            at = to;
            if (/\s$/.test(p) || UNSPACED.test(p))
                open = null;
        }
    });
    if (!words.length)
        return null;
    let from = 0;
    const texts = words.map((w) => {
        const said = w.map((p) => p.text).join('').trimEnd();
        const here = l.text.indexOf(said, from);
        if (here < 0)
            return `${said} `;
        from = here + said.length;
        return l.text[from] === ' ' ? `${said} ` : said;
    });
    return asides(texts).map(({ text, aside }, i) => {
        const w = words[i];
        const at = rel(w[0].start);
        const len = Math.max(0.06, rel(w.at(-1).end) - at);
        const total = text.trimEnd().length;
        const steps = [];
        let done = 0;
        if (w.length > 1) {
            for (const p of w) {
                steps.push({ at: rel(p.start), share: done / total });
                done += p.text.trim().length;
                steps.push({ at: rel(p.end), share: done / total });
            }
        }
        return { text, at, len, ...(steps.length ? { steps } : {}), hold: holdOf(len, total), aside };
    });
}
function holdOf(len, letters) {
    const over = len - Math.max(HOLD, letters * LETTER);
    return over < 0 || letters > 14 ? 0 : clamp(over / 1.6 + 0.25, 0, 1);
}
function asides(words) {
    let inside = false;
    return words.map((text) => {
        if (/^[^)]*[(（]/.test(text))
            inside = true;
        const aside = inside;
        if (/[)）][^(]*$/.test(text))
            inside = false;
        return { text, aside };
    });
}
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

},
"content/clock.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOOK_AGAIN = exports.LOOK = void 0;
exports.readSong = readSong;
exports.onSong = onSong;
const track_ts_1 = __r("content/track.ts");
function readSong() {
    const m = (0, track_ts_1.media)();
    return {
        t: m?.currentTime ?? 0,
        at: performance.now(),
        rate: m?.playbackRate || 1,
        running: !!m && !m.paused && !m.ended && !m.seeking && m.readyState > 2,
    };
}
exports.LOOK = 1000;
exports.LOOK_AGAIN = 120;
const TURNS = ['play', 'playing', 'pause', 'seeking', 'seeked', 'ratechange', 'waiting', 'stalled', 'emptied', 'ended', 'timeupdate'];
function onSong(fn) {
    for (const e of TURNS)
        document.addEventListener(e, fn, true);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden)
            fn();
    });
}

},
"content/sung-line.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SungLine = exports.calm = void 0;
const spring_ts_1 = __r("shared/spring.ts");
const dom_ts_1 = __r("content/dom.ts");
const timeline_ts_1 = __r("content/timeline.ts");
const UNLIT = 0.34;
const HOP = (0, spring_ts_1.spring)(260, 17);
const RISE = (0, spring_ts_1.spring)(210, 21);
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.documentElement.classList.contains('frst-motion');
exports.calm = calm;
const LOOSE = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]+$/u;
class SungLine {
    phrase;
    arriving;
    el;
    words;
    time = new timeline_ts_1.Timeline();
    constructor(phrase, arriving = false) {
        this.phrase = phrase;
        this.arriving = arriving;
        this.words = phrase.units.map(word);
        this.el = (0, dom_ts_1.h)('span', { class: `frst-sung${phrase.timed ? ' is-timed' : ''}`, dir: 'auto' });
        if (!phrase.text)
            this.el.append((0, dom_ts_1.h)('span', { class: 'frst-dots', hidden: !Number.isFinite(phrase.length) }, (0, dom_ts_1.h)('i'), (0, dom_ts_1.h)('i'), (0, dom_ts_1.h)('i')));
        phrase.units.forEach((u, i) => {
            this.el.append(this.words[i]);
            if (u.text.endsWith(' '))
                this.el.append(' ');
        });
    }
    perform() {
        this.rest();
        const still = (0, exports.calm)();
        this.el.classList.add('is-singing');
        if (!this.phrase.text)
            return this.countDown(still);
        this.phrase.units.forEach((u, i) => {
            if (this.phrase.timed)
                this.sing(this.words[i], u, still);
            else
                this.bloom(this.words[i], u, still);
        });
        if (this.phrase.timed && this.arriving)
            this.time.add(this.el, { opacity: [0, 1], translate: still ? ['0 0', '0 0'] : ['0 0.5em', '0 0'] }, 0, RISE.ms, RISE.easing);
        if (!still)
            this.shine();
    }
    follow(song) {
        return this.time.follow({ ...song, t: song.t - this.phrase.cue });
    }
    rest() {
        const raised = this.phrase.timed && !this.time.empty && !(0, exports.calm)();
        this.time.clear();
        this.el.classList.remove('is-singing');
        if (raised)
            for (const w of this.words)
                w.animate({ translate: [LIFT, '0 0'] }, { duration: 420, easing: 'ease-out' });
    }
    bloom(el, u, still) {
        if (still)
            return this.time.add(el, { opacity: [this.arriving ? 0 : UNLIT, 1] }, 0, 240);
        if (this.arriving) {
            this.time.add(el, { opacity: [0, 1] }, u.at, u.len * 700, 'ease-out');
            this.time.add(el, { translate: ['0 0.55em', '0 0'], scale: ['0.94', '1'] }, u.at, RISE.ms, RISE.easing);
            return;
        }
        this.time.add(el, { opacity: [UNLIT, 1] }, u.at, u.len * 1000, 'cubic-bezier(0.3, 0, 0.2, 1)');
        const up = u.len * 380;
        const ms = up + HOP.ms;
        this.time.add(el, [{ translate: '0 0', easing: 'cubic-bezier(0.3, 0, 0.4, 1)' }, { translate: '0 -0.13em', offset: up / ms, easing: HOP.easing }, { translate: '0 0' }], u.at, ms);
    }
    sing(el, u, still) {
        const ms = u.len * 1000;
        const place = (share) => `${((1 - share) * 100).toFixed(2)}% 0`;
        const sweep = (u.steps ?? [{ at: u.at, share: 0 }, { at: u.at + u.len, share: 1 }]).map((s) => {
            const at = place(s.share);
            return { offset: Math.min(1, Math.max(0, (s.at - u.at) / u.len)), maskPosition: at, webkitMaskPosition: at };
        });
        this.time.add(el, sweep, u.at, ms);
        if (still)
            return;
        this.time.add(el, { translate: ['0 0', LIFT] }, u.at, Math.max(ms, 380), 'cubic-bezier(0.3, 0, 0.2, 1)');
        if (!u.hold)
            return;
        const grow = 1 + 0.13 * u.hold;
        const letters = el.children.length ? [...el.children] : [el];
        const each = ms * (letters.length > 1 ? 0.7 : 1);
        letters.forEach((l, i) => {
            const at = u.at + ((ms - each) * i) / Math.max(1, letters.length - 1) / 1000;
            this.time.add(l, { scale: ['1', String(grow), '1'], ...(l === el ? {} : { translate: ['0 0', `0 ${-0.07 * u.hold}em`, '0 0'] }) }, at, each, 'ease-in-out');
        });
        this.time.add(el, { opacity: [0, 0.35 + 0.55 * u.hold, 0] }, u.at, ms, 'ease-in-out', '::after');
    }
    shine() {
        const { length, swell } = this.phrase;
        if (!Number.isFinite(length))
            return this.time.add(this.el, { opacity: [0, 1] }, 0, 700, 'ease-out', '::before');
        const ms = length * 1000;
        const rise = Math.min(0.3, 450 / ms);
        const fall = Math.max(0.6, 1 - 500 / ms);
        this.time.add(this.el, [{ opacity: 0 }, { opacity: 1, offset: rise }, { opacity: 0.75, offset: fall }, { opacity: 0 }], 0, ms, 'linear', '::before');
        if (swell > 0.05)
            this.time.add(this.el, { scale: ['1', String(1 + 0.07 * swell), '1'] }, 0, ms, 'cubic-bezier(0.4, 0, 0.3, 1)');
    }
    countDown(still) {
        const { length } = this.phrase;
        if (!Number.isFinite(length))
            return;
        const dots = this.el.firstElementChild;
        const last = Math.min(0.9, length * 0.25);
        const third = (length - last) / 3;
        [...dots.children].forEach((d, i) => this.time.add(d, { opacity: [0.28, 1] }, i * third, third * 1000));
        if (still)
            return;
        const ms = length * 1000;
        const wait = (length - last) / length;
        const breaths = Math.max(1, Math.round((length - last) / 2.4));
        const frames = [];
        for (let i = 0; i <= breaths * 2; i++)
            frames.push({ offset: (wait * i) / (breaths * 2), scale: i % 2 ? '1.14' : '1', opacity: 1, easing: 'ease-in-out' });
        frames.push({ offset: wait + (1 - wait) * 0.45, scale: '1.32', opacity: 1, easing: 'ease-in' }, { offset: 1, scale: '0.5', opacity: 0 });
        this.time.add(dots, frames, 0, ms);
    }
}
exports.SungLine = SungLine;
const LIFT = '0 -0.07em';
function word(u) {
    const text = u.text.trimEnd();
    const loose = u.hold > 0 && LOOSE.test(text);
    return (0, dom_ts_1.h)('span', { class: `frst-w${u.aside ? ' is-aside' : ''}`, 'data-text': u.hold ? text : undefined }, ...(loose ? [...text].map((c) => (0, dom_ts_1.h)('i', {}, c)) : [text]));
}

},
"content/timeline.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Timeline = void 0;
const clock_ts_1 = __r("shared/clock.ts");
class Timeline {
    moves = [];
    placed = null;
    get empty() {
        return this.moves.length === 0;
    }
    add(el, frames, at, ms, easing = 'linear', pseudoElement) {
        const a = el.animate(frames, { delay: at * 1000, duration: Math.max(1, ms), easing, fill: 'both', pseudoElement });
        a.pause();
        this.moves.push(a);
    }
    follow(here) {
        if (this.placed && !(0, clock_ts_1.turned)(this.placed, here))
            return false;
        this.placed = here;
        for (const a of this.moves) {
            if (here.running) {
                const own = (a.effect.target?.ownerDocument.defaultView ?? window).performance.now();
                a.playbackRate = here.rate;
                a.startTime = own - (performance.now() - here.at) - (here.t * 1000) / here.rate;
            }
            else {
                a.pause();
                a.currentTime = here.t * 1000;
            }
        }
        return true;
    }
    clear() {
        for (const a of this.moves)
            a.cancel();
        this.moves = [];
        this.placed = null;
    }
}
exports.Timeline = Timeline;

},
"shared/clock.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.turned = exports.expected = void 0;
const expected = (r, now) => (r.running ? r.t + ((now - r.at) / 1000) * r.rate : r.t);
exports.expected = expected;
const SLIP = 0.02;
const turned = (last, now) => last.running !== now.running || last.rate !== now.rate || Math.abs((0, exports.expected)(last, now.at) - now.t) > SLIP;
exports.turned = turned;

},
"content/hud.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Hud = void 0;
const dom_ts_1 = __r("content/dom.ts");
const SHOW_MS = 1600;
class Hud {
    el = (0, dom_ts_1.h)('div', { id: 'frst-hud', role: 'status', 'data-frst-over': true, hidden: true });
    timer = 0;
    waiting = false;
    show(text, o = {}) {
        if (this.waiting && !o.action)
            return;
        this.waiting = !!o.action;
        if (!this.el.isConnected)
            document.body.append(this.el);
        const meter = (0, dom_ts_1.h)('span', { class: 'frst-hud-meter', 'aria-hidden': 'true' }, (0, dom_ts_1.h)('i'));
        if (o.level !== undefined)
            meter.style.setProperty('--level', String(Math.min(1, Math.max(0, o.level))));
        const button = o.action && (0, dom_ts_1.h)('button', { type: 'button' }, o.action.label);
        button?.addEventListener('click', () => {
            this.hide();
            o.action?.run();
        });
        this.el.replaceChildren(...(o.icon ? [(0, dom_ts_1.icon)(o.icon)] : []), (0, dom_ts_1.h)('span', { class: 'frst-hud-text' }, text), ...(o.level === undefined ? [] : [meter]), ...(button ? [button] : []));
        this.el.hidden = false;
        window.clearTimeout(this.timer);
        if (!o.action)
            this.timer = window.setTimeout(() => this.hide(), SHOW_MS);
    }
    hide() {
        this.waiting = false;
        this.el.hidden = true;
    }
}
exports.Hud = Hud;

},
"content/lyrics.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LyricsView = exports.LyricsStore = void 0;
const lyrics_ts_1 = __r("shared/lyrics.ts");
const phrase_ts_1 = __r("shared/phrase.ts");
const player_ts_1 = __r("shared/player.ts");
const romanize_ts_1 = __r("shared/romanize.ts");
const spring_ts_1 = __r("shared/spring.ts");
const clock_ts_1 = __r("content/clock.ts");
const dom_ts_1 = __r("content/dom.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const track_ts_1 = __r("content/track.ts");
const translate_ts_1 = __r("content/translate.ts");
const AHEAD = 30;
class LyricsStore {
    state = { kind: 'off' };
    nudge = 0;
    readings = { romanize: false, translate: false };
    roman = null;
    translated = [];
    translation = { is: 'off' };
    enabled = false;
    track = null;
    seq = 0;
    queried = 0;
    rechecked = false;
    settledAt = 0;
    ahead = null;
    lookedAhead = false;
    nudges = {};
    translator = new translate_ts_1.LyricsTranslator();
    listeners = new Set();
    constructor() {
        document.addEventListener('timeupdate', () => {
            this.recheck();
            this.lookAhead();
        }, true);
        chrome.storage.local
            .get(lyrics_ts_1.NUDGES_KEY)
            .then((got) => {
            this.nudges = (0, lyrics_ts_1.parseNudges)(got[lyrics_ts_1.NUDGES_KEY]);
            this.nudge = this.nudgeFor(this.track);
            this.tell();
        })
            .catch((err) => console.warn('Frost: could not read lyric timings', err));
    }
    song() {
        const r = (0, clock_ts_1.readSong)();
        return { ...r, t: r.t - this.nudge };
    }
    jump(line) {
        (0, track_ts_1.seek)(line.time + this.nudge);
    }
    wordsAt(seconds) {
        if (this.state.kind !== 'synced')
            return '';
        return this.state.phrases[(0, phrase_ts_1.phraseAt)(this.state.phrases, seconds - this.nudge)]?.text ?? '';
    }
    subscribe(fn) {
        this.listeners.add(fn);
        fn();
    }
    unsubscribe(fn) {
        this.listeners.delete(fn);
    }
    setEnabled(on) {
        if (on === this.enabled)
            return;
        this.enabled = on;
        this.load();
    }
    setTrack(t) {
        if (t?.title === this.track?.title && t?.artist === this.track?.artist && t?.ad === this.track?.ad)
            return;
        this.track = t;
        this.rechecked = false;
        this.lookedAhead = false;
        this.nudge = this.nudgeFor(t);
        this.load();
    }
    setReadings(r, clicked = false) {
        const translate = r.translate !== this.readings.translate || (clicked && r.translate);
        this.readings = { ...r };
        if (translate)
            this.startTranslating(clicked);
        this.tell();
    }
    retry() {
        this.load();
    }
    setNudge(dir) {
        if (!this.track)
            return;
        this.nudge = dir === 'reset' ? 0 : (0, lyrics_ts_1.nudged)(this.nudge, dir);
        this.nudges = (0, lyrics_ts_1.withNudge)(this.nudges, (0, lyrics_ts_1.songKey)(this.track.title, this.track.artist), this.nudge);
        chrome.storage.local.set({ [lyrics_ts_1.NUDGES_KEY]: this.nudges }).catch((err) => console.warn('Frost: could not save the lyric timing', err));
        this.tell();
    }
    nudgeFor(t) {
        return t ? (this.nudges[(0, lyrics_ts_1.songKey)(t.title, t.artist)] ?? 0) : 0;
    }
    recheck() {
        const k = this.state.kind;
        if (this.rechecked || !this.track?.title || k === 'off' || k === 'loading' || performance.now() < this.settledAt)
            return;
        const d = (0, track_ts_1.songLength)();
        if (!d || Math.abs(d - this.queried) <= lyrics_ts_1.DURATION_TOLERANCE)
            return;
        this.rechecked = true;
        this.load();
    }
    lookAhead() {
        if (this.lookedAhead || !this.enabled || !this.track || this.track.ad)
            return;
        const m = (0, track_ts_1.media)();
        const left = m ? m.duration - m.currentTime : NaN;
        if (!(left < AHEAD))
            return;
        this.lookedAhead = true;
        const { items, current } = (0, track_ts_1.readQueue)();
        const next = current >= 0 ? items[current + 1] : undefined;
        if (!next?.title || !next.duration)
            return;
        void this.ask({ title: next.title, artist: next.artist, album: '', duration: next.duration }).then((lyrics) => {
            if (lyrics.kind !== 'error')
                this.ahead = { key: (0, lyrics_ts_1.songKey)(next.title, next.artist), duration: next.duration, lyrics };
        });
    }
    async ask(query) {
        try {
            const res = await chrome.runtime.sendMessage({ type: player_ts_1.MSG.lyrics, query });
            return (0, lyrics_ts_1.parseLyrics)(res && typeof res === 'object' ? res.lyrics : undefined);
        }
        catch (err) {
            console.warn('Frost: lyrics request failed', err);
            return { kind: 'error' };
        }
    }
    tell() {
        for (const fn of this.listeners)
            fn();
    }
    set(s) {
        this.state = s.kind === 'synced' ? { kind: 'synced', phrases: (0, phrase_ts_1.score)(s.lines) } : s;
        this.roman = (0, romanize_ts_1.romanizeAll)(this.lines());
        this.startTranslating(false);
        this.tell();
    }
    lines() {
        if (this.state.kind === 'synced')
            return this.state.phrases.map((p) => p.text);
        return this.state.kind === 'plain' ? this.state.text.split(/\r?\n/) : [];
    }
    startTranslating(clicked) {
        this.translator.stop();
        this.translated = [];
        this.translation = { is: 'off' };
        const lines = this.lines();
        if (!this.readings.translate || !(0, translate_ts_1.canTranslate)() || !lines.length)
            return;
        this.translator
            .start(lines, clicked, (s) => {
            this.translation = s;
            this.tell();
        }, (i, text) => {
            this.translated[i] = text;
            this.tell();
        })
            .catch((err) => {
            console.warn('Frost: could not translate the lyrics', err);
            this.translation = { is: 'unavailable' };
            this.tell();
        });
    }
    load() {
        const seq = ++this.seq;
        const t = this.track;
        if (!this.enabled || !t?.title || t.ad)
            return this.set({ kind: 'off' });
        const ready = this.ahead?.key === (0, lyrics_ts_1.songKey)(t.title, t.artist) && !this.rechecked ? this.ahead : null;
        this.ahead = null;
        if (ready) {
            this.queried = ready.duration;
            this.settledAt = performance.now() + 2000;
            return this.set(ready.lyrics);
        }
        this.set({ kind: 'loading' });
        void (async () => {
            await new Promise((r) => window.setTimeout(r, 700));
            if (seq !== this.seq)
                return;
            this.queried = (0, track_ts_1.songLength)();
            const lyrics = await this.ask({ title: t.title, artist: t.artist, album: t.album, duration: this.queried });
            if (seq === this.seq)
                this.set(lyrics);
        })();
    }
}
exports.LyricsStore = LyricsStore;
const EYE = 0.36;
const GLIDE = (0, spring_ts_1.spring)(105, 18);
const LAG = 34;
const FAR = 4;
class LyricsView {
    store;
    save;
    el;
    scroller = (0, dom_ts_1.h)('div', { class: 'frst-ly-scroll' });
    tools = (0, dom_ts_1.h)('div', { class: 'frst-ly-tools', role: 'toolbar', 'aria-label': 'Lyrics options' });
    credit = (0, dom_ts_1.h)('p', { class: 'frst-ly-credit' }, 'Lyrics from LRCLIB');
    phrases = [];
    rows = [];
    shown = null;
    current = -2;
    timer = 0;
    visible = false;
    browsingUntil = 0;
    toolsShown = '';
    glides = new Map();
    constructor(store, save) {
        this.store = store;
        this.save = save;
        this.el = (0, dom_ts_1.h)('div', { class: 'frst-lyrics', role: 'region', 'aria-label': 'Lyrics' }, this.scroller, this.tools);
        const browse = () => {
            this.browsingUntil = performance.now() + 3500;
            this.el.classList.add('is-browsing');
            this.follow();
        };
        this.scroller.addEventListener('wheel', browse, { passive: true });
        this.scroller.addEventListener('touchmove', browse, { passive: true });
        this.scroller.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key))
                browse();
        });
        (0, clock_ts_1.onSong)(() => this.follow());
        new IntersectionObserver(([e]) => {
            this.visible = e.isIntersecting;
            if (this.visible)
                this.refresh();
            else
                window.clearTimeout(this.timer);
        }).observe(this.el);
        new ResizeObserver(() => this.settle('snap')).observe(this.scroller);
        store.subscribe(() => this.sync());
    }
    refresh() {
        this.rows[this.current]?.sung?.rest();
        this.current = -2;
        this.follow('snap');
    }
    sync() {
        if (this.store.state !== this.shown)
            this.render(this.store.state);
        const taller = this.paintReadings();
        this.renderTools();
        this.follow();
        if (taller)
            this.settle('snap');
    }
    render(s) {
        this.shown = s;
        this.phrases = [];
        this.rows = [];
        this.glides.clear();
        this.current = -2;
        this.el.dataset.kind = s.kind;
        this.scroller.scrollTop = 0;
        const note = (text, ...extra) => this.scroller.replaceChildren((0, dom_ts_1.h)('div', { class: 'frst-ly-note' }, (0, dom_ts_1.h)('p', {}, text), ...extra));
        switch (s.kind) {
            case 'off':
                return note('No lyrics to show right now.');
            case 'loading':
                return this.scroller.replaceChildren(...[64, 82, 48, 74].map((w) => (0, dom_ts_1.h)('div', { class: 'frst-ly-skeleton', style: `width:${w}%` })));
            case 'none':
                return note('No lyrics found for this song.');
            case 'instrumental':
                return note('Instrumental. Enjoy the music.');
            case 'error': {
                const retry = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-ly-retry' }, 'Try again');
                retry.addEventListener('click', () => this.store.retry());
                return note('Couldn’t reach LRCLIB for lyrics.', retry);
            }
            case 'plain':
                this.rows = this.store.lines().map((ln) => ({ el: (0, dom_ts_1.h)('p', { class: `frst-ly-line is-plain${ln.trim() ? '' : ' is-gap'}` }, (0, dom_ts_1.h)('span', {}, ln)), sung: null, d: null }));
                return this.scroller.replaceChildren(...this.rows.map((r) => r.el), this.credit);
            case 'synced':
                this.phrases = s.phrases;
                this.rows = s.phrases.map((p) => {
                    const sung = new sung_line_ts_1.SungLine(p);
                    const el = (0, dom_ts_1.h)('button', { type: 'button', class: `frst-ly-line${p.text ? '' : ' is-gap'}`, 'aria-label': p.text || 'Instrumental break' }, sung.el);
                    el.addEventListener('click', () => {
                        this.store.jump(p);
                        this.browsingUntil = 0;
                        this.el.classList.remove('is-browsing');
                        if (!(0, track_ts_1.isPlaying)())
                            (0, track_ts_1.media)()?.play().catch((err) => console.warn('Frost: could not resume playback', err));
                    });
                    return { el, sung, d: null };
                });
                this.scroller.replaceChildren((0, dom_ts_1.h)('div', { class: 'frst-ly-pad' }), ...this.rows.map((r) => r.el), this.credit, (0, dom_ts_1.h)('div', { class: 'frst-ly-pad' }));
        }
    }
    paintReadings() {
        const { readings, roman, translated } = this.store;
        let moved = false;
        this.rows.forEach(({ el }, i) => {
            const subs = [
                ['roman', readings.romanize ? roman?.[i] : null],
                ['translation', readings.translate ? translated[i] : null],
            ];
            for (const [kind, text] of subs) {
                const had = el.querySelector(`.is-${kind}`);
                if ((had?.textContent ?? '') === (text ?? ''))
                    continue;
                moved = true;
                if (!text)
                    had?.remove();
                else if (had)
                    had.textContent = text;
                else {
                    const sub = (0, dom_ts_1.h)('span', { class: `frst-ly-sub is-${kind}` }, text);
                    if (kind === 'translation')
                        sub.lang = navigator.language;
                    el.append(sub);
                }
            }
            const p = this.phrases[i];
            if (moved && p?.text)
                el.setAttribute('aria-label', [p.text, ...subs.map(([, t]) => t)].filter(Boolean).join('. '));
        });
        return moved;
    }
    renderTools() {
        const { state, readings, roman, translation, nudge } = this.store;
        const now = JSON.stringify([state.kind, readings, !!roman, translation, nudge]);
        if (now === this.toolsShown)
            return;
        this.toolsShown = now;
        const words = state.kind === 'synced' || state.kind === 'plain';
        const toggle = (label, title, on, face, change) => {
            const b = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-ly-tool', 'aria-pressed': String(on), 'aria-label': label, title }, face);
            b.addEventListener('click', () => {
                const next = { ...readings, ...change };
                this.store.setReadings(next, true);
                this.save(next);
            });
            return b;
        };
        const tools = [];
        if (words && roman)
            tools.push(toggle('Latin letters', 'Show the words in Latin letters', readings.romanize, 'Aa', { romanize: !readings.romanize }));
        if (words && (0, translate_ts_1.canTranslate)()) {
            const asking = readings.translate && translation.is === 'ask';
            const on = readings.translate && !asking && translation.is !== 'unavailable';
            const title = translation.is === 'unavailable' ? 'No translation needed, or none that Chrome can do, for this song' : asking ? 'Download this language once and translate' : on ? 'Hide the translation' : 'Translate the lyrics on this computer';
            const b = toggle('Translation', title, on, (0, dom_ts_1.icon)(dom_ts_1.ICONS.translate), { translate: asking || !readings.translate });
            if (translation.is === 'loading')
                b.append((0, dom_ts_1.h)('span', {}, `${Math.round(translation.progress * 100)}%`));
            b.disabled = translation.is === 'unavailable';
            tools.push(b);
        }
        if (state.kind === 'synced') {
            const move = (dir, sign, label) => {
                const b = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-ly-tool', 'aria-label': label, title: label }, sign);
                b.addEventListener('click', () => this.store.setNudge(dir));
                return b;
            };
            const reset = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-ly-tool is-value', title: 'Lyric timing. Click to reset', disabled: !nudge }, nudge ? `${nudge > 0 ? '+' : '−'}${Math.abs(nudge)} s` : 'In time');
            reset.addEventListener('click', () => this.store.setNudge('reset'));
            tools.push((0, dom_ts_1.h)('span', { class: 'frst-ly-nudge', role: 'group', 'aria-label': 'Lyric timing' }, move(-1, '−', 'Show the lyrics earlier'), reset, move(1, '+', 'Show the lyrics later')));
        }
        const focused = [...this.tools.querySelectorAll('button')].indexOf(document.activeElement);
        this.tools.replaceChildren(...tools);
        if (focused >= 0)
            this.tools.querySelectorAll('button')[focused]?.focus();
    }
    follow(how = 'glide') {
        window.clearTimeout(this.timer);
        if (!this.visible || !this.phrases.length)
            return;
        const song = this.store.song();
        const i = (0, phrase_ts_1.phraseAt)(this.phrases, song.t);
        const browse = this.browsingUntil ? this.browsingUntil - performance.now() : clock_ts_1.LOOK;
        if (browse <= 0) {
            this.browsingUntil = 0;
            this.el.classList.remove('is-browsing');
        }
        const turned = i !== this.current;
        if (turned)
            this.turnTo(i);
        if (turned || browse <= 0)
            this.settle(how);
        const moved = this.rows[i]?.sung?.follow(song);
        if (!(0, track_ts_1.isPlaying)() && !this.browsingUntil)
            return;
        const next = this.phrases[i + 1];
        const due = next && song.running ? ((next.cue - song.t) / song.rate) * 1000 : clock_ts_1.LOOK;
        this.timer = window.setTimeout(() => this.follow(), Math.max(8, Math.min(due, browse > 0 ? browse : clock_ts_1.LOOK, moved ? clock_ts_1.LOOK_AGAIN : clock_ts_1.LOOK)));
    }
    turnTo(i) {
        this.rows[this.current]?.sung?.rest();
        this.current = i;
        this.rows.forEach((row, k) => {
            const d = Math.max(-FAR, Math.min(FAR, k - i));
            if (d === row.d)
                return;
            row.d = d;
            row.el.classList.toggle('is-active', d === 0);
            row.el.classList.toggle('is-past', d < 0);
            if (d === 0)
                row.el.setAttribute('aria-current', 'true');
            else
                row.el.removeAttribute('aria-current');
            row.el.style.setProperty('--frst-ly-d', String(Math.abs(d)));
        });
        this.rows[i]?.sung?.perform();
    }
    settle(how) {
        const height = this.scroller.clientHeight;
        const row = this.rows[Math.max(0, this.current)]?.el;
        if (!row || !height || !this.phrases.length || this.browsingUntil)
            return;
        const from = this.scroller.scrollTop;
        const to = Math.min(this.scroller.scrollHeight - height, Math.max(0, row.offsetTop + row.offsetHeight / 2 - height * EYE));
        const moves = how === 'glide' && !(0, sung_line_ts_1.calm)();
        if (Math.abs(to - from) < 1 && moves)
            return;
        const lines = [...this.rows.map((r) => r.el), this.credit];
        const seen = moves ? lines.filter((el) => el.offsetTop + el.offsetHeight > Math.min(from, to) - 80 && el.offsetTop < Math.max(from, to) + height + 80) : [];
        const drift = seen.map((el) => (this.glides.has(el) ? Number.parseFloat(getComputedStyle(el).translate.split(' ')[1] ?? '0') || 0 : 0));
        for (const a of this.glides.values())
            a.cancel();
        this.glides.clear();
        this.scroller.scrollTop = to;
        const far = Math.max(-height * 0.8, Math.min(height * 0.8, to - from));
        seen.forEach((el, n) => {
            const behind = (lines.indexOf(el) - this.current) * Math.sign(far);
            const a = el.animate({ translate: [`0 ${far + drift[n]}px`, '0 0'] }, { duration: GLIDE.ms, easing: GLIDE.easing, delay: Math.max(0, Math.min(8, behind)) * LAG, fill: 'backwards' });
            this.glides.set(el, a);
            a.onfinish = () => this.glides.delete(el);
        });
    }
}
exports.LyricsView = LyricsView;

},
"shared/romanize.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.romanize = romanize;
exports.romanizeAll = romanizeAll;
const CONSONANTS = {
    0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'n', 0x1a: 'ch', 0x1b: 'chh', 0x1c: 'j', 0x1d: 'jh', 0x1e: 'ny',
    0x1f: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n', 0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
    0x2a: 'p', 0x2b: 'ph', 0x2c: 'b', 0x2d: 'bh', 0x2e: 'm', 0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh',
    0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
    0x58: 'q', 0x59: 'kh', 0x5a: 'g', 0x5b: 'z', 0x5c: 'd', 0x5d: 'dh', 0x5e: 'f', 0x5f: 'y',
};
const DOTTED = { 0x15: 'q', 0x16: 'kh', 0x17: 'g', 0x1c: 'z', 0x21: 'd', 0x22: 'dh', 0x28: 'n', 0x2b: 'f', 0x2f: 'y', 0x30: 'r', 0x32: 'l', 0x33: 'l', 0x38: 'sh' };
const VOWELS = {
    0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0a: 'oo', 0x0b: 'ri', 0x0c: 'li', 0x0d: 'e', 0x0e: 'e', 0x0f: 'e', 0x10: 'ai',
    0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au',
};
const NORTH = { inherent: 'a', dropsVowels: true, finalNasal: 'n' };
const SOUTH = { inherent: 'a', dropsVowels: false, finalNasal: 'm' };
const BENGALI = {
    inherent: 'o',
    dropsVowels: true,
    finalNasal: 'ng',
    own: { 0x06: 'a', 0x08: 'i', 0x0a: 'u', 0x10: 'oi', 0x14: 'ou', 0x19: 'ng', 0x2f: 'j', 0x5c: 'r', 0x5d: 'rh', 0x70: 'r', 0x71: 'v' },
    dotted: { 0x21: 'r', 0x22: 'rh', 0x2f: 'y' },
};
const BLOCKS = {
    0x0900: NORTH,
    0x0980: BENGALI,
    0x0a00: NORTH,
    0x0a80: NORTH,
    0x0b00: { ...NORTH, dropsVowels: false },
    0x0b80: SOUTH,
    0x0c00: SOUTH,
    0x0c80: SOUTH,
    0x0d00: SOUTH,
};
const GURMUKHI = 0x0a00;
const TAMIL = 0x0b80;
const CHILLU = { 0x7a: 'n', 0x7b: 'n', 0x7c: 'r', 0x7d: 'l', 0x7e: 'l', 0x7f: 'k' };
const HABITS = { में: 'mein', यह: 'yeh', वह: 'woh', वो: 'woh', हमसफर: 'hamsafar', हमसफ़र: 'hamsafar', ॐ: 'om' };
function readSyllables(word, base, script) {
    const out = [];
    const cps = [...word].map((c) => c.codePointAt(0) - base);
    const last = () => out[out.length - 1];
    let joining = false;
    let double = false;
    for (let i = 0; i < cps.length; i++) {
        const c = cps[i];
        const dot = cps[i + 1] === 0x3c;
        let cons = dot ? (script.dotted?.[c] ?? DOTTED[c]) : undefined;
        cons ??= c >= 0x15 ? (script.own?.[c] ?? CONSONANTS[c]) : undefined;
        if (base === 0x0980 && c === 0x4e)
            cons = 't';
        if (cons !== undefined) {
            if (dot)
                i++;
            if (base === 0x0980 && c === 0x2f && joining)
                cons = 'y';
            const on = double ? [cons[0], cons] : [cons];
            double = false;
            if (joining && last())
                last().on.push(...on);
            else
                out.push({ on, vowel: script.inherent, inherent: true, coda: '' });
            joining = false;
            if (base === 0x0980 && c === 0x4e)
                Object.assign(last(), { vowel: '', inherent: false });
            continue;
        }
        if (base === 0x0d00 && CHILLU[c]) {
            out.push({ on: [CHILLU[c]], vowel: '', inherent: false, coda: '' });
            continue;
        }
        if (c === 0x4d) {
            if (last())
                Object.assign(last(), { vowel: '', inherent: false });
            joining = i + 1 < cps.length;
            if (joining && last())
                Object.assign(last(), { vowel: script.inherent, inherent: true });
            continue;
        }
        const sign = c >= 0x3e && c <= 0x4c;
        const key = sign ? c - 0x38 : c;
        const vowel = script.own?.[key] ?? VOWELS[key];
        if (vowel !== undefined) {
            if (sign && last())
                Object.assign(last(), { vowel, inherent: false });
            else
                out.push({ on: [], vowel, inherent: false, coda: '' });
        }
        else if (c === 0x01 || c === 0x02 || (base === GURMUKHI && c === 0x70)) {
            if (last())
                last().coda = c === 0x01 ? 'n' : 'N';
        }
        else if (c === 0x03) {
            if (last())
                last().coda = 'h';
        }
        else if (base === GURMUKHI && c === 0x71)
            double = true;
    }
    return out;
}
function voiceTamil(syllables) {
    const flat = syllables.flatMap((s) => s.on.map((_, k) => ({ s, k })));
    flat.forEach(({ s, k }, i) => {
        const c = s.on[k];
        const before = i > 0 ? flat[i - 1].s.on[flat[i - 1].k] : '';
        const joined = k > 0;
        const doubled = (joined && before === c) || s.on[k + 1] === c;
        const nasal = joined && /^(n|m|ny)$/.test(before);
        const first = i === 0 && s === syllables[0];
        if (doubled)
            return;
        if (c === 'k')
            s.on[k] = first ? 'k' : 'g';
        else if (c === 'ch')
            s.on[k] = nasal ? 'j' : 's';
        else if (c === 't' && !joined)
            s.on[k] = first ? 'th' : 'dh';
        else if (c === 't' && nasal)
            s.on[k] = 'dh';
        else if (c === 'p')
            s.on[k] = first ? 'p' : 'b';
    });
}
function dropVowels(s) {
    const end = s[s.length - 1];
    const spoken = (x) => !!x && x.vowel !== '';
    if (end?.inherent && !end.coda && s.length > 1) {
        if (!(end.on.length > 1 && /^[ryv]/.test(end.on[end.on.length - 1])))
            end.vowel = '';
    }
    for (let i = s.length - 2; i > 0; i--) {
        const [prev, cur, next] = [s[i - 1], s[i], s[i + 1]];
        if (cur.inherent && !cur.coda && cur.on.length === 1 && spoken(prev) && !prev.coda && spoken(next) && next.on.length === 1)
            cur.vowel = '';
    }
}
const cluster = (on) => on
    .join('')
    .replace(/^jny/, 'gy')
    .replace(/chchh/, 'chh')
    .replace(/chch/, 'cch')
    .replace(/ny(?=[^aeiouy])/g, 'n');
function indicWord(word) {
    const clean = word.normalize('NFC').replace(/[\u200c\u200d]/g, '');
    const habit = HABITS[clean] ?? HABITS[clean.normalize('NFKC')];
    if (habit)
        return habit;
    const base = clean.codePointAt(0) & ~0x7f;
    const script = BLOCKS[base];
    if (!script)
        return word;
    const s = readSyllables(clean, base, script);
    if (base === TAMIL)
        voiceTamil(s);
    if (script.dropsVowels)
        dropVowels(s);
    const single = s.filter((x) => x.vowel).length === 1;
    return s
        .map((x, i) => {
        const next = s[i + 1];
        const ends = !next;
        let v = x.vowel;
        const short = ends && !(single && x.coda) && (script.dropsVowels || !single);
        if (short && (x.on.length || i))
            v = v === 'aa' ? 'a' : v === 'ee' ? 'i' : v === 'oo' ? 'u' : v;
        let coda = x.coda;
        if (coda === 'N')
            coda = ends || (script.finalNasal === 'ng' && !!next) ? script.finalNasal : /^[pbm]/.test(next.on[0] ?? '') ? 'm' : 'n';
        return cluster(x.on) + v + coda;
    })
        .join('');
}
const LEAD = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MID = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const TAIL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const CARRY = ['', 'g', 'kk', 'ks', 'n', 'nj', 'n', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'r', 'm', 'b', 'ps', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', ''];
const LEAD_NONE = 11;
const LEAD_H = 18;
const HARDER = { g: 'k', d: 't', j: 'ch', b: 'p' };
function hangul(word) {
    const syl = [...word].map((c) => {
        const n = c.codePointAt(0) - 0xac00;
        return { lead: Math.floor(n / 588), mid: Math.floor((n % 588) / 28), tail: n % 28 };
    });
    let out = '';
    let onset = '';
    syl.forEach((s, i) => {
        out += (i === 0 ? LEAD[s.lead] : onset) + MID[s.mid];
        const next = syl[i + 1];
        if (!next) {
            out += TAIL[s.tail];
            return;
        }
        let tail = TAIL[s.tail];
        onset = LEAD[next.lead];
        const softH = s.tail === 27 || s.tail === 6 || s.tail === 15;
        if (s.tail && next.lead === LEAD_NONE) {
            if (s.tail === 21)
                return void (out += 'ng');
            onset = CARRY[s.tail];
            tail = '';
        }
        else if (softH && HARDER[onset]) {
            onset = HARDER[onset];
            tail = s.tail === 27 ? '' : tail;
        }
        else if (next.lead === LEAD_H && /^[ktp]$/.test(tail)) {
            onset = tail === 't' && s.tail === 22 ? 'ch' : tail;
            tail = '';
        }
        else if (onset === 'n' || onset === 'm') {
            tail = tail === 'k' ? 'ng' : tail === 't' ? 'n' : tail === 'p' ? 'm' : tail;
            if (tail === 'l' && onset === 'n')
                onset = 'l';
        }
        else if (onset === 'r') {
            if (tail === 'l' || tail === 'n')
                tail = onset = 'l';
            else if (tail) {
                onset = 'n';
                tail = tail === 'k' ? 'ng' : tail === 't' ? 'n' : tail === 'p' ? 'm' : tail;
            }
        }
        out += tail;
    });
    return out;
}
const KANA = Object.fromEntries(('あa いi うu えe おo かka きki くku けke こko がga ぎgi ぐgu げge ごgo さsa しshi すsu せse そso ざza じji ずzu ぜze ぞzo たta ちchi つtsu てte とto ' +
    'だda ぢji づzu でde どdo なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo まma みmi むmu めme もmo ' +
    'やya ゆyu よyo らra りri るru れre ろro わwa ゐi ゑe をo んn ゔvu ぁa ぃi ぅu ぇe ぉo ゃya ゅyu ょyo')
    .split(' ')
    .map((p) => [p[0], p.slice(1)]));
function kana(run) {
    const s = run.replace(/[\u30a1-\u30f4]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    let out = '';
    let double = false;
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === 'っ') {
            double = true;
            continue;
        }
        if (c === 'ー') {
            out += /[aeiou]$/.test(out) ? out.slice(-1) : '';
            continue;
        }
        let r = KANA[c] ?? c;
        const small = s[i + 1];
        if (/[ゃゅょ]/.test(small ?? '') && r.endsWith('i')) {
            r = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) + KANA[small][1] : r.slice(0, -1) + KANA[small];
            i++;
        }
        else if (/[ぁぃぇぉ]/.test(small ?? '') && /^(fu|vu|te|de|shi|chi|ji|u)$/.test(r)) {
            r = (r === 'u' ? 'w' : r.replace(/[aeiou]$/, '')) + KANA[small];
            i++;
        }
        if (double) {
            r = (r.startsWith('ch') ? 't' : r[0]) + r;
            double = false;
        }
        out += r;
    }
    return out;
}
const table = (s) => Object.fromEntries(s.split(' ').map((p) => [p[0], p.slice(1)]));
const CYRILLIC = table('аa бb вv гg дd еe ёyo жzh зz иi йy кk лl мm нn оo пp рr сs тt уu фf хkh цts чch шsh щshch ъ ыy ь эe юyu яya іi їyi єye ґg ўu јj љlj њnj ћc ђdj џdz');
const GREEK = table('αa βv γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo');
const letters = (map) => (run) => [...run]
    .map((c) => {
    const low = c.toLowerCase();
    const r = map[low] ?? c;
    return c === low ? r : r.charAt(0).toUpperCase() + r.slice(1);
})
    .join('');
const greek = (run) => letters(GREEK)(run
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ου/gi, 'u')
    .replace(/μπ/gi, 'b')
    .replace(/ντ/gi, 'nt')
    .replace(/γγ|γκ/gi, 'ng'));
const RULES = [
    [/[\u0964\u0965]/g, () => '.'],
    [/[\u0900-\u0963\u0970-\u0d7f\u200c\u200d]+/g, (w) => (/[\u0900-\u0d7f]/.test(w) ? indicWord(w) : '')],
    [/[\uac00-\ud7a3]+/g, hangul],
    [/[\u3041-\u3096\u30a1-\u30fa\u30fc]+/g, kana],
    [/[\u0400-\u04ff]+/g, letters(CYRILLIC)],
    [/[\u0370-\u03ff\u1f00-\u1fff]+/g, greek],
];
const UNREADABLE = /[\p{Script=Han}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}\p{Script=Ethiopic}]/u;
function romanize(text) {
    if (UNREADABLE.test(text))
        return null;
    let out = text;
    for (const [run, read] of RULES)
        out = out.replace(run, read);
    if (out === text)
        return null;
    return out.replace(/\p{L}/u, (c) => c.toUpperCase());
}
function romanizeAll(lines) {
    const out = lines.map(romanize);
    const done = out.filter(Boolean).length;
    const unread = lines.filter((l) => UNREADABLE.test(l)).length;
    return done > 0 && unread <= done * 0.15 ? out : null;
}

},
"content/translate.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LyricsTranslator = exports.canTranslate = void 0;
exports.foreignLines = foreignLines;
function api() {
    const v = Reflect.get(globalThis, 'Translator');
    return v && (typeof v === 'function' || typeof v === 'object') && 'create' in v && 'availability' in v ? v : null;
}
const canTranslate = () => api() !== null;
exports.canTranslate = canTranslate;
const base = (tag) => tag.split('-')[0].toLowerCase();
async function languageOf(text) {
    const got = await chrome.i18n.detectLanguage(text.slice(0, 2000));
    const best = got.languages.reduce((a, b) => (!a || b.percentage > a.percentage ? b : a), null);
    return best && best.language !== 'und' && best.percentage >= 50 ? best.language : null;
}
function foreignLines(lines, tag) {
    const worded = lines.flatMap((l, i) => (/\p{L}/u.test(l) ? [i] : []));
    let own;
    try {
        own = new RegExp(`\\p{Script=${new Intl.Locale(tag).maximize().script}}`, 'u');
    }
    catch {
        return worded;
    }
    const foreign = worded.filter((i) => [...lines[i]].some((c) => /\p{L}/u.test(c) && !own.test(c)));
    return foreign.length ? foreign : worded;
}
class LyricsTranslator {
    run = 0;
    stop() {
        this.run++;
    }
    async start(lines, clicked, onStatus, onLine) {
        const run = ++this.run;
        const live = () => run === this.run;
        const say = (s) => live() && onStatus(s);
        const translator = api();
        const targetLanguage = base(navigator.language);
        const wanted = foreignLines(lines, navigator.language);
        const source = translator && (await languageOf(wanted.map((i) => lines[i]).join('\n')));
        if (!translator || !source || base(source) === targetLanguage)
            return void say({ is: 'unavailable' });
        const pair = { sourceLanguage: source, targetLanguage };
        const ready = await translator.availability(pair);
        if (ready === 'unavailable')
            return void say({ is: 'unavailable' });
        if (ready !== 'available' && !clicked)
            return void say({ is: 'ask' });
        if (!live())
            return;
        say({ is: 'loading', progress: 0 });
        const session = await translator.create({
            ...pair,
            monitor: (m) => m.addEventListener('downloadprogress', (e) => say({ is: 'loading', progress: Number(Reflect.get(e, 'loaded')) || 0 })),
        });
        say({ is: 'on' });
        const done = new Map();
        for (const i of wanted) {
            if (!live())
                break;
            const line = lines[i];
            const text = done.get(line) ?? (await session.translate(line)).trim();
            done.set(line, text);
            if (live() && text && text.toLowerCase() !== line.trim().toLowerCase())
                onLine(i, text);
        }
        session.destroy?.();
    }
}
exports.LyricsTranslator = LyricsTranslator;

},
"content/mini.ts":(exports,__r)=>{"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MiniPlayer = void 0;
const art_ts_1 = __r("shared/art.ts");
const dom_ts_1 = __r("content/dom.ts");
const glyphs_ts_1 = __r("content/glyphs.ts");
const live_line_ts_1 = __r("content/live-line.ts");
const mini_css_1 = __importDefault(__r("content/mini.css"));
const motion_css_1 = __importDefault(__r("content/motion.css"));
const seek_bar_ts_1 = __r("content/seek-bar.ts");
const track_ts_1 = __r("content/track.ts");
function docPip() {
    const v = Reflect.get(window, 'documentPictureInPicture');
    return v && typeof v === 'object' && 'requestWindow' in v ? v : null;
}
class MiniPlayer {
    win = null;
    els = null;
    vars = {};
    liked;
    line;
    seek;
    constructor(lyrics) {
        this.line = new live_line_ts_1.LiveLine(lyrics, (now, next) => {
            this.els?.root.classList.toggle('has-lyric', !!now);
            if (this.els)
                this.els.next.textContent = next;
        });
        this.line.setOn(false);
        this.seek = new seek_bar_ts_1.SeekBar((seconds) => lyrics.wordsAt(seconds));
        for (const e of ['play', 'pause'])
            document.addEventListener(e, () => this.playState(), true);
        document.addEventListener('timeupdate', () => this.likeState(), true);
    }
    static get supported() {
        return docPip() !== null;
    }
    get isOpen() {
        return this.win !== null;
    }
    async toggle() {
        if (this.win)
            return this.close();
        const pip = docPip();
        if (!pip)
            return;
        const win = await pip.requestWindow({ width: 320, height: 420 });
        this.win = win;
        const doc = win.document;
        doc.title = 'Frost by Apurva';
        const style = doc.createElement('style');
        style.textContent = `${fonts()}${motion_css_1.default}${mini_css_1.default}`;
        doc.head.append(style);
        doc.body.append(this.build());
        this.paint(this.vars);
        this.update((0, track_ts_1.readTrack)());
        this.line.setOn(true);
        this.seek.setOn(true);
        doc.addEventListener('keydown', (e) => this.onKey(e));
        win.addEventListener('pagehide', () => this.teardown(), { once: true });
    }
    close() {
        this.win?.close();
        this.teardown();
    }
    paint(vars) {
        this.vars = vars;
        const root = this.win?.document.documentElement;
        if (root)
            for (const [k, v] of Object.entries(vars))
                root.style.setProperty(k, v);
    }
    update(t) {
        const e = this.els;
        if (!e)
            return;
        e.title.textContent = t?.title || 'Nothing playing';
        e.artist.textContent = t?.artist || 'Play something on YouTube Music';
        if (t?.art) {
            e.img.src = (0, art_ts_1.artAtSize)(t.art, 600);
            e.bg.style.backgroundImage = (0, dom_ts_1.cssUrl)((0, art_ts_1.artAtSize)(t.art, 120));
        }
        else {
            e.img.removeAttribute('src');
            e.bg.style.backgroundImage = 'none';
        }
        if (this.win)
            this.win.document.title = t?.title ? `${t.title} · Frost by Apurva` : 'Frost by Apurva';
        this.likeState();
        this.playState();
    }
    teardown() {
        this.line.setOn(false);
        this.seek.setOn(false);
        this.win = null;
        this.els = null;
        this.liked = undefined;
    }
    build() {
        const btn = (cls, label, face, onClick) => {
            const b = (0, dom_ts_1.h)('button', { class: `frst-key ${cls}`, type: 'button', 'aria-label': label, title: label }, face);
            b.addEventListener('click', () => {
                (0, glyphs_ts_1.runPress)(b);
                onClick(b);
            });
            return b;
        };
        const bg = (0, dom_ts_1.h)('div', { class: 'bg', 'aria-hidden': 'true' });
        const img = (0, dom_ts_1.h)('img', { alt: '', draggable: 'false' });
        const title = (0, dom_ts_1.h)('p', { class: 'title' });
        const artist = (0, dom_ts_1.h)('p', { class: 'artist' });
        const next = (0, dom_ts_1.h)('p', { class: 'line-next' });
        const skipTo = (which) => (b) => {
            (0, glyphs_ts_1.runSkip)(b);
            (0, track_ts_1.press)(which);
        };
        const prev = btn('is-skip', 'Previous', (0, glyphs_ts_1.skipGlyph)(true), skipTo('prev'));
        const play = btn('is-play', 'Play', (0, glyphs_ts_1.playGlyph)(), () => (0, track_ts_1.press)('play'));
        const skip = btn('is-skip', 'Next', (0, glyphs_ts_1.skipGlyph)(), skipTo('next'));
        const likeBtn = btn('is-tool is-like', 'Like', (0, glyphs_ts_1.heartGlyph)(), () => {
            (0, track_ts_1.like)();
            window.setTimeout(() => {
                this.likeState();
                (0, glyphs_ts_1.runHeart)(likeBtn, !!this.liked);
            }, 300);
        });
        const root = (0, dom_ts_1.h)('main', { class: 'mini' }, bg, (0, dom_ts_1.h)('div', { class: 'art' }, img), (0, dom_ts_1.h)('div', { class: 'meta' }, (0, dom_ts_1.h)('div', { class: 'text' }, title, artist), likeBtn), (0, dom_ts_1.h)('div', { class: 'lyric', 'aria-live': 'off' }, this.line.el, next), this.seek.el, (0, dom_ts_1.h)('div', { class: 'ctls' }, prev, play, skip));
        this.els = { root, bg, img, title, artist, next, prev, play, skip, like: likeBtn };
        return root;
    }
    likeState() {
        const e = this.els;
        if (!e)
            return;
        const liked = (0, track_ts_1.likeState)();
        if (liked === this.liked)
            return;
        this.liked = liked;
        e.like.hidden = liked === null;
        e.like.setAttribute('aria-pressed', String(!!liked));
        e.like.title = liked ? 'Remove like' : 'Like';
    }
    playState() {
        const e = this.els;
        if (!e)
            return;
        const playing = (0, track_ts_1.isPlaying)();
        e.root.classList.toggle('is-playing', playing);
        e.play.classList.toggle('is-on', playing);
        e.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        e.play.title = playing ? 'Pause' : 'Play';
    }
    onKey(e) {
        if (e.metaKey || e.ctrlKey || e.altKey)
            return;
        const keys = {
            Space: () => this.els?.play.click(),
            ArrowLeft: () => this.els?.prev.click(),
            ArrowRight: () => this.els?.skip.click(),
        };
        const fn = keys[e.code];
        const t = e.target;
        const target = t && typeof t === 'object' && 'closest' in t && typeof t.closest === 'function' ? t : null;
        if (target?.closest('button, input'))
            return;
        if (fn) {
            e.preventDefault();
            fn();
        }
    }
}
exports.MiniPlayer = MiniPlayer;
const fonts = () => `@font-face { font-family: 'Frost Figtree'; src: url('${chrome.runtime.getURL('fonts/figtree-latin-wght-normal.woff2')}') format('woff2'); font-weight: 300 900; }\n`;

},
"content/glyphs.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.screenGlyph = exports.queueGlyph = exports.wordsGlyph = exports.heartGlyph = exports.skipGlyph = exports.playGlyph = void 0;
exports.runSkip = runSkip;
exports.runHeart = runHeart;
exports.runPress = runPress;
exports.roll = roll;
exports.followPointer = followPointer;
const spring_ts_1 = __r("shared/spring.ts");
const dom_ts_1 = __r("content/dom.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const NS = 'http://www.w3.org/2000/svg';
const POP = (0, spring_ts_1.spring)(420, 15);
const SLIDE = (0, spring_ts_1.spring)(300, 24);
function draw(cls, ...parts) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', `frst-glyph ${cls}`);
    for (const [name, d] of parts) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', name);
        p.setAttribute('d', d);
        svg.append(p);
    }
    return svg;
}
const TRIANGLE = 'M-3.4 -5.3 L4.1 0 L-3.4 5.3 Z';
const HEART = 'M12 20.2C5.4 15.9 2.9 12.7 2.9 9.1c0-2.8 2.1-4.8 4.6-4.8 1.9 0 3.6 1 4.5 2.7.9-1.7 2.6-2.7 4.5-2.7 2.5 0 4.6 2 4.6 4.8 0 3.6-2.5 6.8-9.1 11.1Z';
const playGlyph = () => draw('is-play', ['is-l', 'M8.4 5.6 L13.7 8.8 L13.7 15.2 L8.4 18.4 Z'], ['is-r', 'M13.7 8.8 L19 12 L19 12 L13.7 15.2 Z']);
exports.playGlyph = playGlyph;
const skipGlyph = (back = false) => draw(`is-skip${back ? ' is-back' : ''}`, ['is-0', TRIANGLE], ['is-1', TRIANGLE], ['is-2', TRIANGLE]);
exports.skipGlyph = skipGlyph;
const heartGlyph = () => draw('is-heart', ['is-line', HEART], ['is-fill', HEART]);
exports.heartGlyph = heartGlyph;
const wordsGlyph = () => draw('is-lines', ['', 'M5.3 4.8H18.7A1.8 1.8 0 0 1 20.5 6.6V14.4A1.8 1.8 0 0 1 18.7 16.2H12L7.8 19.8V16.2H5.3A1.8 1.8 0 0 1 3.5 14.4V6.6A1.8 1.8 0 0 1 5.3 4.8Z'], ['', 'M7.8 8.9H16.2M7.8 12.1H12.6']);
exports.wordsGlyph = wordsGlyph;
const queueGlyph = () => draw('is-lines', ['', 'M4 6.5H20M4 12H12.5M4 17.5H12.5'], ['is-solid', 'M16.6 12.2L20.6 14.75L16.6 17.3Z']);
exports.queueGlyph = queueGlyph;
const screenGlyph = () => draw('is-screen', ['is-c', 'M4.5 9.5V6A1.5 1.5 0 0 1 6 4.5H9.5'], ['is-c', 'M14.5 4.5H18A1.5 1.5 0 0 1 19.5 6V9.5'], ['is-c', 'M19.5 14.5V18A1.5 1.5 0 0 1 18 19.5H14.5'], ['is-c', 'M9.5 19.5H6A1.5 1.5 0 0 1 4.5 18V14.5']);
exports.screenGlyph = screenGlyph;
function runSkip(button) {
    if ((0, sung_line_ts_1.calm)())
        return;
    const [a, b, c] = ['is-0', 'is-1', 'is-2'].map((n) => button.querySelector(`.${n}`));
    const at = (x, scale) => `translate(${x}px, 12px) scale(${scale})`;
    const move = (el, frames) => el?.animate(frames, { duration: SLIDE.ms, easing: SLIDE.easing });
    move(a, { transform: [at(1.5, 0), at(8.1, 1)], opacity: [0, 1] });
    move(b, { transform: [at(8.1, 1), at(15.6, 1)] });
    move(c, { transform: [at(15.6, 1), at(23, 0)], opacity: [1, 0] });
}
function runHeart(button, liked) {
    if ((0, sung_line_ts_1.calm)())
        return;
    const heart = button.querySelector('.frst-glyph');
    if (!liked)
        return void heart?.animate({ scale: ['1', '0.82', '1'] }, { duration: 260, easing: 'ease-out' });
    heart?.animate({ scale: ['0.55', '1'] }, { duration: POP.ms, easing: POP.easing });
    const sparks = Array.from({ length: 10 }, (_, i) => {
        const s = (0, dom_ts_1.h)('i', { class: `frst-spark${i % 2 ? ' is-small' : ''}` });
        const turn = (i / 10) * 2 * Math.PI - Math.PI / 2;
        const far = i % 2 ? 19 : 25;
        const out = `${(Math.cos(turn) * far).toFixed(1)}px ${(Math.sin(turn) * far).toFixed(1)}px`;
        button.append(s);
        s.animate([{ translate: '0 0', scale: '0.2', opacity: 1 }, { translate: out, scale: '1', opacity: 1, offset: 0.55 }, { translate: out, scale: '0', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
        return s;
    });
    window.setTimeout(() => sparks.forEach((s) => s.remove()), 640);
}
function runPress(button, byKey = false) {
    if ((0, sung_line_ts_1.calm)())
        return;
    if (byKey)
        button.animate([{ scale: '1', easing: 'ease-out' }, { scale: '0.86', offset: 0.14, easing: POP.easing }, { scale: '1' }], { duration: POP.ms });
    const ring = (0, dom_ts_1.h)('i', { class: 'frst-ring' });
    button.append(ring);
    const a = ring.animate({ scale: ['0.7', '1.45'], opacity: [0.55, 0] }, { duration: 520, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
    a.onfinish = () => ring.remove();
}
function roll(el, text, dir = 1, axis = 'y') {
    const old = el.lastElementChild;
    if (old?.textContent === text)
        return;
    const next = (0, dom_ts_1.h)('span', {}, text);
    if (!old || (0, sung_line_ts_1.calm)() || !el.offsetWidth)
        return el.replaceChildren(next);
    const at = (d) => (axis === 'y' ? `0 ${d}em` : `${d}em 0`);
    el.replaceChildren(old, next);
    old.setAttribute('aria-hidden', 'true');
    const a = old.animate({ translate: ['0 0', at(-0.7 * dir)], opacity: [1, 0] }, { duration: 170, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => old.remove();
    next.animate({ translate: [at(0.9 * dir), '0 0'], opacity: [0, 1] }, { duration: SLIDE.ms, easing: SLIDE.easing, delay: 60, fill: 'backwards' });
}
function followPointer(root) {
    root.addEventListener('pointermove', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.frst-key') : null;
        if (!b)
            return;
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left) / r.width).toFixed(3));
        b.style.setProperty('--my', ((e.clientY - r.top) / r.height).toFixed(3));
    }, { passive: true });
}

},
"content/mini.css":(exports,__r)=>{exports.default="/* Frost's mini player, written into its Picture-in-Picture window as a <style> after motion.css. */\n\n:root {\n  --frst-bg: #12141c;\n  --frst-surface: #1b1e28;\n  --frst-raised: #262a36;\n  --frst-text: rgba(247, 247, 247, 0.94);\n  --frst-text2: rgba(230, 230, 230, 0.62);\n  --frst-text3: rgba(217, 217, 217, 0.34);\n  --frst-sep: rgba(230, 230, 230, 0.1);\n  --frst-accent: #9db4ff;\n  --frst-on-accent: #0b0d14;\n  --frst-glow: rgba(157, 180, 255, 0.45);\n  --ease: cubic-bezier(0.22, 1, 0.36, 1);\n  color-scheme: dark;\n}\n* {\n  box-sizing: border-box;\n}\nhtml,\nbody {\n  margin: 0;\n  height: 100%;\n  overflow: hidden;\n  background: var(--frst-bg);\n  color: var(--frst-text);\n  font: 500 13px/1.35 'Frost Figtree', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, sans-serif;\n  -webkit-font-smoothing: antialiased;\n  user-select: none;\n}\n:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n[hidden] {\n  display: none !important;\n}\n\n.mini {\n  position: relative;\n  isolation: isolate;\n  height: 100%;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  grid-template-rows: minmax(0, 1fr) auto auto auto auto;\n  gap: 9px;\n  padding: 16px 18px 14px;\n}\n.bg {\n  position: absolute;\n  inset: -30%;\n  z-index: -2;\n  background: radial-gradient(circle at 40% 30%, var(--frst-glow), transparent 65%) center / cover no-repeat;\n  filter: blur(42px) saturate(1.6);\n  opacity: 0.75;\n  transition: background-image 600ms ease;\n}\n.mini::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: -1;\n  background: linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 25%, transparent), color-mix(in srgb, var(--frst-bg) 82%, transparent) 70%);\n}\n\n.art {\n  min-height: 0;\n  min-width: 0;\n  display: grid;\n  place-items: center;\n  /* The cover is the largest square that fits whatever room the window leaves it. */\n  container-type: size;\n}\n.art img {\n  width: min(100cqw, 100cqh);\n  height: min(100cqw, 100cqh);\n  object-fit: cover;\n  border-radius: 12px;\n  box-shadow: 0 22px 40px -18px var(--frst-glow), 0 12px 24px -12px rgba(0, 0, 0, 0.7), 0 0 0 0.5px rgba(255, 255, 255, 0.12);\n  transform: scale(0.94);\n  transition: transform 500ms var(--ease);\n}\n.is-playing .art img {\n  transform: none;\n}\n.art img:not([src]) {\n  visibility: hidden;\n}\n\n.meta {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n.text {\n  flex: 1;\n  min-width: 0;\n}\n.title,\n.artist {\n  margin: 0;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.title {\n  font-size: 16px;\n  font-weight: 750;\n  letter-spacing: -0.02em;\n}\n.artist {\n  color: var(--frst-text2);\n}\n\n.lyric {\n  display: none;\n  align-content: center;\n  /* Two lines of the song and a glimpse of the next, whichever of them there are, so the cover keeps its size. */\n  height: 66px;\n  text-align: center;\n}\n.has-lyric .lyric {\n  display: grid;\n}\n.lyric .frst-sung {\n  font-size: 18px;\n  font-weight: 780;\n  line-height: 1.16;\n  letter-spacing: -0.02em;\n  text-wrap: balance;\n}\n.line-next {\n  margin: 3px 0 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n  color: var(--frst-text3);\n}\n.line-next:empty {\n  display: none;\n}\n\n.frst-seek {\n  gap: 8px;\n}\n.frst-seek .frst-time {\n  min-width: 3.2ch;\n  font-size: 11px;\n}\n.frst-seek-bar {\n  height: 18px;\n}\n.frst-seek-rail {\n  height: 5px;\n}\n.frst-seek-bar:hover .frst-seek-rail {\n  height: 9px;\n}\n.frst-seek-tip {\n  max-width: 200px;\n  padding: 5px 10px 6px;\n}\n\n.ctls {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 14px;\n}\n.frst-key.is-skip {\n  width: 44px;\n  height: 44px;\n}\n.frst-key.is-skip > svg {\n  width: 27px;\n  height: 27px;\n}\n.frst-key.is-play {\n  width: 54px;\n  height: 54px;\n  border-radius: 27px;\n}\n.frst-key.is-play.is-on {\n  border-radius: 19px;\n}\n.frst-key.is-play > svg {\n  width: 27px;\n  height: 27px;\n}\n.frst-key.is-like {\n  width: 34px;\n  height: 34px;\n}\n.frst-key.is-like > svg {\n  width: 20px;\n  height: 20px;\n}\n\n/* A short, wide window becomes a strip: art on the left, everything else beside it. */\n@media (max-height: 260px) {\n  .mini {\n    grid-template-columns: auto minmax(0, 1fr);\n    grid-template-rows: auto auto 1fr;\n    column-gap: 14px;\n    row-gap: 6px;\n    padding: 12px 14px;\n  }\n  .art {\n    grid-row: 1 / 4;\n    align-self: stretch;\n    width: min(calc(100vh - 24px), 140px);\n  }\n  .meta,\n  .frst-seek,\n  .ctls {\n    grid-column: 2;\n  }\n  .lyric {\n    display: none !important;\n  }\n  .ctls {\n    justify-content: flex-start;\n    gap: 6px;\n  }\n  .frst-key.is-play {\n    width: 42px;\n    height: 42px;\n    border-radius: 21px;\n  }\n  .frst-key.is-play.is-on {\n    border-radius: 15px;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * {\n    transition: none !important;\n  }\n}\n"
},
"content/motion.css":(exports,__r)=>{exports.default="/*\n * The parts of Frost that move with the song, used on the page and again inside the mini player's own window:\n * the sung line, and the faces of the transport buttons.\n */\n\n/* A spring with a little give, for things you press. */\n:root {\n  --frst-pop: linear(0, 0.101, 0.329, 0.592, 0.826, 1, 1.105, 1.149, 1.148, 1.12, 1.08, 1.042, 1.011, 0.99, 0.979, 0.977, 0.979, 0.985, 0.991, 0.996, 1);\n}\n\n/* ---------- The sung line ---------- */\n\n.frst-sung {\n  position: relative;\n  isolation: isolate;\n  display: block;\n  transform-origin: 0 50%;\n}\n/* Light behind the words, in the song's own colour. */\n.frst-sung::before {\n  content: '';\n  position: absolute;\n  z-index: -1;\n  inset: -1em -1.6em;\n  /* Steps that ease off, so there's no edge to see. */\n  background: radial-gradient(closest-side, color-mix(in srgb, var(--frst-glow, transparent) 34%, transparent), color-mix(in srgb, var(--frst-glow, transparent) 21%, transparent) 38%, color-mix(in srgb, var(--frst-glow, transparent) 7%, transparent) 72%, transparent);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-w {\n  position: relative;\n  display: inline-block;\n  max-width: 100%;\n}\n/* Backing vocals, as lyrics write them in brackets: quieter. */\n.frst-w.is-aside {\n  font-size: 0.86em;\n  font-weight: 500;\n}\n.frst-w i {\n  display: inline-block;\n  font-style: inherit;\n  white-space: pre;\n}\n/* Word by word: each word is a window onto a strip that is lit on the left and dim on the right, and singing slides the\n   strip along. At 100% the word is dim and at 0% it's lit, whatever its width. */\n.frst-sung.is-timed.is-singing .frst-w {\n  --edge: 0.55em;\n  /* Room for the glow of a held word inside the mask. */\n  padding: 0.3em 0.34em;\n  margin: -0.3em -0.34em;\n  -webkit-mask: linear-gradient(90deg, #000 calc(50% - var(--edge) / 2), rgba(0, 0, 0, 0.34) calc(50% + var(--edge) / 2)) 100% 0 / calc(200% + var(--edge)) 100% no-repeat;\n  mask: linear-gradient(90deg, #000 calc(50% - var(--edge) / 2), rgba(0, 0, 0, 0.34) calc(50% + var(--edge) / 2)) 100% 0 / calc(200% + var(--edge)) 100% no-repeat;\n}\n.frst-w[data-text]::after {\n  content: attr(data-text);\n  position: absolute;\n  inset: 0;\n  padding: inherit;\n  white-space: nowrap;\n  color: transparent;\n  text-shadow: 0 0 0.16em color-mix(in srgb, var(--frst-text, #fff) 70%, transparent), 0 0 0.6em var(--frst-glow, #fff);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-dots {\n  display: inline-flex;\n  gap: 0.24em;\n  padding: 0.34em 0.1em;\n}\n.frst-dots[hidden] {\n  display: none;\n}\n.frst-dots i {\n  width: 0.3em;\n  height: 0.3em;\n  border-radius: 50%;\n  background: currentColor;\n  opacity: 0.28;\n}\n/* One line at a time: the leaving line is taken out of the flow, so the place is the size of the new one. */\n.frst-live {\n  position: relative;\n  min-width: 0;\n}\n.frst-live .frst-sung {\n  transform-origin: 50% 50%;\n}\n\n/* ---------- Buttons ---------- */\n\n.frst-key {\n  --mx: 0.5;\n  --my: 0.5;\n  all: unset;\n  box-sizing: border-box;\n  position: relative;\n  isolation: isolate;\n  flex: none;\n  display: inline-grid;\n  place-items: center;\n  width: 40px;\n  height: 40px;\n  border-radius: 999px;\n  color: var(--frst-text, #fff);\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n  transition: scale 620ms var(--frst-pop), color 200ms ease, border-radius 620ms var(--frst-pop), opacity 200ms ease;\n}\n/* Down fast, back up on the spring above. */\n.frst-key:active {\n  scale: 0.86;\n  transition: scale 90ms ease-out, color 200ms ease;\n}\n.frst-key[hidden] {\n  display: none;\n}\n.frst-key:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.frst-key:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 3px;\n}\n/* Glass lit from wherever the pointer is. */\n.frst-key::before {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: -1;\n  border-radius: inherit;\n  background: radial-gradient(circle at calc(var(--mx) * 100%) calc(var(--my) * 100%), color-mix(in srgb, var(--frst-text, #fff) 26%, transparent), color-mix(in srgb, var(--frst-text, #fff) 8%, transparent) 70%);\n  box-shadow: inset 0 0.5px 0 color-mix(in srgb, var(--frst-text, #fff) 34%, transparent), inset 0 0 0 0.5px color-mix(in srgb, var(--frst-text, #fff) 12%, transparent);\n  opacity: 0;\n  scale: 0.8;\n  transition: opacity 180ms ease, scale 420ms var(--frst-pop);\n}\n.frst-key:not(:disabled):hover::before,\n.frst-key:focus-visible::before {\n  opacity: 1;\n  scale: 1;\n}\n.frst-key > svg {\n  width: 22px;\n  height: 22px;\n  /* The face leans a little toward the pointer. */\n  translate: calc((var(--mx) - 0.5) * 3px) calc((var(--my) - 0.5) * 3px);\n  transition: translate 200ms ease-out;\n}\n.frst-key:not(:hover) > svg {\n  translate: 0 0;\n}\n.frst-ring {\n  position: absolute;\n  inset: 0;\n  z-index: -2;\n  border-radius: inherit;\n  box-shadow: inset 0 0 0 1.5px var(--frst-accent, #9db4ff), 0 0 16px var(--frst-glow, transparent);\n  opacity: 0;\n  pointer-events: none;\n}\n.frst-spark {\n  position: absolute;\n  left: 50%;\n  top: 50%;\n  width: 5px;\n  height: 5px;\n  margin: -2.5px;\n  border-radius: 50%;\n  background: var(--frst-accent, #9db4ff);\n  pointer-events: none;\n}\n.frst-spark.is-small {\n  width: 3px;\n  height: 3px;\n  margin: -1.5px;\n  background: var(--frst-text, #fff);\n}\n\n/* Play: a lit button in the song's own colour. Round to start, and squarer while the music runs. */\n.frst-key.is-play {\n  width: 68px;\n  height: 68px;\n  border-radius: 34px;\n  color: var(--frst-on-accent, #0b0d14);\n  background: linear-gradient(180deg, color-mix(in srgb, var(--frst-accent, #9db4ff), #fff 26%), var(--frst-accent, #9db4ff) 58%, color-mix(in srgb, var(--frst-accent, #9db4ff), #000 10%));\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(0, 0, 0, 0.16), 0 10px 26px -8px var(--frst-glow, rgba(0, 0, 0, 0.5)), 0 6px 14px -8px rgba(0, 0, 0, 0.6);\n}\n.frst-key.is-play.is-on {\n  border-radius: 24px;\n}\n.frst-key.is-play::before {\n  z-index: 0;\n  scale: 1;\n  background: radial-gradient(circle at calc(var(--mx) * 100%) calc(var(--my) * 100%), rgba(255, 255, 255, 0.5), transparent 62%);\n  box-shadow: none;\n}\n.frst-key.is-play > svg {\n  position: relative;\n  width: 32px;\n  height: 32px;\n}\n.frst-key.is-skip {\n  width: 56px;\n  height: 56px;\n}\n.frst-key.is-skip > svg {\n  width: 36px;\n  height: 36px;\n}\n.frst-key.is-tool {\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-key.is-tool:not(:disabled):hover {\n  color: var(--frst-text, #fff);\n}\n.frst-key.is-tool:is([aria-pressed='true'], .is-on) {\n  color: var(--frst-accent, #9db4ff);\n}\n.frst-key.is-tool:is([aria-pressed='true'], .is-on)::before {\n  opacity: 1;\n  scale: 1;\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 18%, transparent);\n  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--frst-accent, #9db4ff) 34%, transparent);\n}\n\n.frst-glyph {\n  overflow: visible;\n  fill: currentColor;\n  stroke: currentColor;\n  stroke-width: 1.9;\n  stroke-linejoin: round;\n  stroke-linecap: round;\n}\n/* A triangle in two halves, and the two bars they turn into. */\n.frst-glyph.is-play path {\n  transition: d 420ms var(--frst-pop);\n}\n.is-on > .frst-glyph .is-l {\n  d: path('M7.6 5.6 L9.6 5.6 L9.6 18.4 L7.6 18.4 Z');\n}\n.is-on > .frst-glyph .is-r {\n  d: path('M14.4 5.6 L16.4 5.6 L16.4 18.4 L14.4 18.4 Z');\n}\n.frst-glyph.is-skip {\n  stroke-width: 1.7;\n}\n.frst-glyph.is-back {\n  scale: -1 1;\n}\n.frst-glyph .is-0 {\n  transform: translate(8.1px, 12px);\n  opacity: 0;\n}\n.frst-glyph .is-1 {\n  transform: translate(8.1px, 12px);\n}\n.frst-glyph .is-2 {\n  transform: translate(15.6px, 12px);\n}\n.frst-glyph.is-heart {\n  stroke-width: 1.8;\n}\n.frst-glyph .is-line,\n.frst-glyph.is-lines path {\n  fill: none;\n}\n.frst-glyph.is-lines .is-solid {\n  fill: currentColor;\n}\n.frst-glyph .is-fill {\n  transform-box: fill-box;\n  transform-origin: 50% 55%;\n  scale: 0;\n  opacity: 0;\n  transition: scale 420ms var(--frst-pop), opacity 120ms ease;\n}\n[aria-pressed='true'] > .frst-glyph .is-fill {\n  scale: 1;\n  opacity: 1;\n}\n.frst-glyph .is-c {\n  fill: none;\n  transform-box: fill-box;\n  transform-origin: 50% 50%;\n  transition: rotate 520ms var(--frst-pop);\n}\n.is-on > .frst-glyph .is-c {\n  rotate: 180deg;\n}\n\n/* ---------- The song as a line ---------- */\n\n.frst-seek {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 14px;\n}\n.frst-seek .frst-time {\n  min-width: 34px;\n  font-size: 12.5px;\n  font-weight: 600;\n  letter-spacing: 0;\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-seek .frst-time:last-child {\n  text-align: right;\n}\n.frst-seek-bar {\n  position: relative;\n  display: block;\n  height: 22px;\n}\n.frst-seek-rail {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: 50%;\n  height: 6px;\n  translate: 0 -50%;\n  border-radius: 99px;\n  overflow: hidden;\n  background: color-mix(in srgb, var(--frst-text, #fff) 17%, transparent);\n  transition: height 420ms var(--frst-pop);\n}\n.frst-seek-bar:hover .frst-seek-rail,\n.frst-seek-bar:has(:focus-visible) .frst-seek-rail {\n  height: 12px;\n}\n.frst-seek-run,\n.frst-seek-fill {\n  position: absolute;\n  inset: 0;\n  border-radius: 99px;\n}\n.frst-seek-fill {\n  translate: -100% 0;\n  /* Brightest at the playhead. */\n  background: linear-gradient(90deg, color-mix(in srgb, var(--frst-accent, #9db4ff) 72%, transparent), var(--frst-accent, #9db4ff) 60%, color-mix(in srgb, var(--frst-accent, #9db4ff), var(--frst-text, #fff) 36%));\n}\n.frst-seek-input {\n  -webkit-appearance: none;\n  appearance: none;\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  margin: 0;\n  opacity: 0;\n  cursor: pointer;\n}\n.frst-seek-input::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  width: 1px;\n  height: 22px;\n}\n.frst-seek-input:disabled {\n  cursor: default;\n}\n.frst-seek-bar:has(:focus-visible) {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 2px;\n  border-radius: 8px;\n}\n/* The section that repeats, between its two flags. */\n.frst-seek-section {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  min-width: 2px;\n  box-sizing: border-box;\n  border-inline: 2px solid var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-text, #fff) 14%, transparent);\n  border-radius: 4px;\n  pointer-events: none;\n}\n.frst-seek-section[hidden] {\n  display: none;\n}\n.frst-seek-section.is-open {\n  border-right: 0;\n  border-radius: 1px;\n}\n.frst-seek-section b {\n  position: absolute;\n  bottom: calc(100% + 1px);\n  font-size: 10px;\n  font-weight: 800;\n  line-height: 1;\n  color: var(--frst-text, #fff);\n}\n.frst-seek-section b:first-child {\n  left: -4px;\n}\n.frst-seek-section b:last-child {\n  right: -4px;\n}\n.frst-seek-section.is-open b:last-child {\n  display: none;\n}\n.frst-seek-tip {\n  position: absolute;\n  left: 0;\n  bottom: calc(100% + 9px);\n  translate: -50% 0;\n  display: grid;\n  justify-items: center;\n  gap: 1px;\n  width: max-content;\n  max-width: 300px;\n  padding: 7px 13px 8px;\n  border-radius: 13px;\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-raised, #262a36) 94%, transparent);\n  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--frst-text, #fff) 14%, transparent), 0 14px 34px -12px rgba(0, 0, 0, 0.7);\n  pointer-events: none;\n}\n.frst-seek-tip[hidden] {\n  display: none;\n}\n.frst-seek-tip b {\n  font-size: 13px;\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n}\n.frst-seek-tip span {\n  max-width: 100%;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.62));\n}\n.frst-seek-tip span:empty {\n  display: none;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .frst-key,\n  .frst-key *,\n  .frst-key::before,\n  .frst-seek-rail {\n    transition: none !important;\n  }\n  .frst-key:active {\n    scale: 1;\n    opacity: 0.7;\n  }\n}\n"
},
"content/seek-bar.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeekBar = void 0;
const art_ts_1 = __r("shared/art.ts");
const spring_ts_1 = __r("shared/spring.ts");
const clock_ts_1 = __r("content/clock.ts");
const dom_ts_1 = __r("content/dom.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const timeline_ts_1 = __r("content/timeline.ts");
const track_ts_1 = __r("content/track.ts");
const CATCH_UP = (0, spring_ts_1.spring)(170, 24);
const JUMP = 1.5;
class SeekBar {
    wordsAt;
    el;
    now = (0, dom_ts_1.h)('span', { class: 'frst-time' }, '0:00');
    total = (0, dom_ts_1.h)('span', { class: 'frst-time' }, '0:00');
    input = (0, dom_ts_1.h)('input', { class: 'frst-seek-input', type: 'range', min: 0, max: 1, step: 'any', value: 0, 'aria-label': 'Seek' });
    fill = (0, dom_ts_1.h)('i', { class: 'frst-seek-fill' });
    run = (0, dom_ts_1.h)('span', { class: 'frst-seek-run' }, this.fill);
    section = (0, dom_ts_1.h)('span', { class: 'frst-seek-section', 'aria-hidden': 'true', hidden: true }, (0, dom_ts_1.h)('b', {}, 'A'), (0, dom_ts_1.h)('b', {}, 'B'));
    tip = (0, dom_ts_1.h)('span', { class: 'frst-seek-tip', 'aria-hidden': 'true', hidden: true }, (0, dom_ts_1.h)('b'), (0, dom_ts_1.h)('span'));
    time = new timeline_ts_1.Timeline();
    length = 0;
    at = 0;
    on = false;
    holding = false;
    constructor(wordsAt) {
        this.wordsAt = wordsAt;
        const bar = (0, dom_ts_1.h)('span', { class: 'frst-seek-bar' }, (0, dom_ts_1.h)('span', { class: 'frst-seek-rail' }, this.run), this.section, this.input, this.tip);
        this.el = (0, dom_ts_1.h)('div', { class: 'frst-seek' }, this.now, bar, this.total);
        this.input.addEventListener('input', () => {
            const from = this.at;
            const first = !this.holding;
            this.holding = true;
            this.paint(Number(this.input.value) * this.length);
            if (first)
                this.catchUp(from);
        });
        this.input.addEventListener('change', () => {
            this.holding = false;
            (0, track_ts_1.seek)(Number(this.input.value) * this.length);
            this.follow();
            if (!bar.matches(':hover'))
                this.tip.hidden = true;
        });
        bar.addEventListener('pointermove', (e) => this.look(e), { passive: true });
        bar.addEventListener('pointerleave', () => {
            if (!this.holding)
                this.tip.hidden = true;
        });
        (0, clock_ts_1.onSong)(() => this.follow());
    }
    get isHeld() {
        return this.holding;
    }
    owns(t) {
        return t === this.input;
    }
    setOn(on) {
        this.on = on;
        if (on)
            this.follow();
        else {
            this.time.clear();
            this.length = 0;
        }
    }
    setSection({ a, b }) {
        const d = (0, track_ts_1.songLength)();
        this.section.hidden = a === null || !d;
        if (a === null || !d)
            return;
        this.section.classList.toggle('is-open', b === null);
        this.section.style.left = `${(a / d) * 100}%`;
        this.section.style.width = `${(((b ?? a) - a) / d) * 100}%`;
    }
    follow() {
        if (!this.on || this.holding)
            return;
        const song = (0, clock_ts_1.readSong)();
        const length = (0, track_ts_1.songLength)();
        const before = this.at;
        if (length !== this.length || this.time.empty) {
            this.time.clear();
            this.length = length;
            this.input.disabled = !length;
            say(this.total, (0, art_ts_1.formatTime)(length));
            if (length)
                this.time.add(this.fill, { translate: ['-100% 0', '0 0'] }, 0, length * 1000);
        }
        if (!length)
            return this.paint(0);
        this.time.follow(song);
        this.paint(song.t);
        this.catchUp(before);
    }
    catchUp(from) {
        const by = from - this.at;
        if (Math.abs(by) < JUMP || !this.length || (0, sung_line_ts_1.calm)())
            return;
        this.run.animate({ translate: [`${Math.max(-100, Math.min(100, (by / this.length) * 100))}% 0`, '0 0'] }, { duration: CATCH_UP.ms, easing: CATCH_UP.easing });
    }
    paint(t) {
        this.at = t;
        say(this.now, (0, art_ts_1.formatTime)(t));
        const share = this.length ? Math.min(1, t / this.length) : 0;
        if (this.holding)
            this.time.follow({ t, at: performance.now(), rate: 1, running: false });
        else
            this.input.value = String(share);
        this.input.setAttribute('aria-valuetext', `${(0, art_ts_1.formatTime)(t)} of ${(0, art_ts_1.formatTime)(this.length)}`);
    }
    look(e) {
        const r = this.input.getBoundingClientRect();
        if (!this.length || !r.width)
            return;
        const share = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const t = share * this.length;
        const [time, words] = this.tip.children;
        say(time, (0, art_ts_1.formatTime)(t));
        say(words, this.wordsAt(t));
        this.tip.hidden = false;
        const half = this.tip.offsetWidth / 2;
        const x = share * r.width;
        this.tip.style.left = `${Math.min(r.width - half, Math.max(half, x))}px`;
        this.tip.style.setProperty('--point', `${x}px`);
    }
}
exports.SeekBar = SeekBar;
function say(el, text) {
    if (el.textContent !== text)
        el.textContent = text;
}

},
"content/practice.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Practice = void 0;
const art_ts_1 = __r("shared/art.ts");
const practice_ts_1 = __r("shared/practice.ts");
const dom_ts_1 = __r("content/dom.ts");
const track_ts_1 = __r("content/track.ts");
class Practice {
    onChange;
    loop = { ...practice_ts_1.NO_LOOP };
    speed = 1;
    marks = (0, dom_ts_1.h)('div', { class: 'frst-loop-marks', 'aria-hidden': 'true', hidden: true }, (0, dom_ts_1.h)('i'));
    loopChip = (0, dom_ts_1.h)('button', { class: 'frst-chip', type: 'button', hidden: true });
    speedChip = (0, dom_ts_1.h)('button', { class: 'frst-chip', type: 'button', hidden: true });
    song = '';
    timer = 0;
    constructor(onChange) {
        this.onChange = onChange;
        document.addEventListener('timeupdate', () => this.tick(), true);
        for (const e of ['ratechange', 'loadeddata', 'playing'])
            document.addEventListener(e, () => this.holdSpeed(), true);
        this.loopChip.addEventListener('click', (e) => {
            e.stopPropagation();
            this.clearLoop();
        });
        this.speedChip.addEventListener('click', (e) => {
            e.stopPropagation();
            this.setSpeed(1);
        });
    }
    setSpeed(rate) {
        this.speed = rate;
        const m = (0, track_ts_1.media)();
        if (m && !(0, track_ts_1.isAd)())
            m.playbackRate = rate;
        this.render();
    }
    mark() {
        const m = (0, track_ts_1.media)();
        if (!m)
            return;
        const next = (0, practice_ts_1.markLoop)(this.loop, m.currentTime);
        if (next.b !== null && next.a !== null)
            next.b = Math.max(next.a + 0.5, Math.min(next.b, ((0, track_ts_1.songLength)() || Infinity) - 0.5));
        this.loop = next;
        if (next.b !== null && next.a !== null)
            (0, track_ts_1.seek)(next.a);
        this.render();
    }
    clearLoop() {
        this.loop = { ...practice_ts_1.NO_LOOP };
        this.render();
    }
    setTrack(song) {
        if (song === this.song)
            return;
        this.song = song;
        if (this.loop.a !== null)
            this.clearLoop();
    }
    holdSpeed() {
        const m = (0, track_ts_1.media)();
        if (m && this.speed !== 1 && !(0, track_ts_1.isAd)() && m.playbackRate !== this.speed)
            m.playbackRate = this.speed;
    }
    tick() {
        const m = (0, track_ts_1.media)();
        if (!m || m.paused)
            return;
        const left = (0, practice_ts_1.untilJump)(this.loop, m.currentTime);
        if (left === null || this.timer)
            return;
        const ms = (left / (m.playbackRate || 1)) * 1000;
        if (ms > 350)
            return;
        this.timer = window.setTimeout(() => {
            this.timer = 0;
            const { a } = this.loop;
            if (a !== null && !m.paused && (0, practice_ts_1.untilJump)(this.loop, m.currentTime) !== null)
                (0, track_ts_1.seek)(a);
        }, ms);
    }
    render() {
        const { a, b } = this.loop;
        const d = (0, track_ts_1.songLength)();
        this.loopChip.hidden = a === null;
        if (a !== null) {
            const span = `${(0, art_ts_1.formatTime)(a)}–${b === null ? '…' : (0, art_ts_1.formatTime)(b)}`;
            this.loopChip.replaceChildren((0, dom_ts_1.icon)(dom_ts_1.ICONS.loop), (0, dom_ts_1.h)('span', {}, span));
            this.loopChip.title = b === null ? 'Mark the end of the section, or click to cancel' : 'Click to stop repeating';
            this.loopChip.setAttribute('aria-label', b === null ? `Section starts at ${(0, art_ts_1.formatTime)(a)}. Cancel` : `Repeating ${span}. Stop repeating`);
        }
        this.marks.hidden = a === null || !d;
        if (a !== null && d) {
            this.marks.style.setProperty('--from', String(a / d));
            this.marks.style.setProperty('--to', String((b ?? a) / d));
            this.marks.classList.toggle('is-open', b === null);
        }
        this.speedChip.hidden = this.speed === 1;
        if (this.speed !== 1) {
            this.speedChip.replaceChildren((0, dom_ts_1.icon)(dom_ts_1.ICONS.speed), (0, dom_ts_1.h)('span', {}, (0, practice_ts_1.formatSpeed)(this.speed)));
            this.speedChip.title = 'Click for normal speed';
            this.speedChip.setAttribute('aria-label', `Playing at ${(0, practice_ts_1.formatSpeed)(this.speed)}. Back to normal speed`);
        }
        this.onChange();
    }
}
exports.Practice = Practice;

},
"content/replay.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Recorder = void 0;
const replay_ts_1 = __r("shared/replay.ts");
const track_ts_1 = __r("content/track.ts");
class Recorder {
    enabled = false;
    track = null;
    id = '';
    listened = 0;
    lastT = null;
    play = null;
    writes = Promise.resolve();
    constructor() {
        document.addEventListener('timeupdate', () => this.tick(), true);
        window.addEventListener('pagehide', () => this.finish());
    }
    setEnabled(on) {
        this.enabled = on;
    }
    setTrack(t) {
        const id = t ? `${t.title}\u0000${t.artist}` : '';
        if (id === this.id)
            return;
        this.finish();
        this.track = t;
        this.id = id;
    }
    tick() {
        const m = (0, track_ts_1.media)();
        if (!this.enabled || !this.track?.title || this.track.ad || !m || !(0, track_ts_1.isPlaying)()) {
            this.lastT = null;
            return;
        }
        const now = m.currentTime;
        const step = (0, replay_ts_1.listenStep)(this.lastT, now);
        if (step.restart)
            this.finish();
        this.listened += step.add;
        this.lastT = now;
        if (!this.play && (0, replay_ts_1.countsAsPlay)(this.listened, (0, track_ts_1.songLength)())) {
            this.play = { t: Date.now(), title: this.track.title, artist: this.track.artist, art: this.track.art, s: Math.round(this.listened) };
            const p = this.play;
            this.write((plays) => [...plays, p]);
        }
    }
    finish() {
        const p = this.play;
        if (p) {
            const s = Math.round(this.listened);
            this.write((plays) => plays.map((q) => (q.t === p.t && q.title === p.title ? { ...q, s } : q)));
        }
        this.play = null;
        this.listened = 0;
        this.lastT = null;
    }
    write(change) {
        this.writes = this.writes
            .then(async () => {
            const got = await chrome.storage.local.get(replay_ts_1.PLAYS_KEY);
            await chrome.storage.local.set({ [replay_ts_1.PLAYS_KEY]: (0, replay_ts_1.prune)(change((0, replay_ts_1.parsePlays)(got[replay_ts_1.PLAYS_KEY])), Date.now()) });
        })
            .catch((err) => console.warn('Frost: could not save to your Replay history', err));
    }
}
exports.Recorder = Recorder;

},
"shared/replay.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KEEP_DAYS = exports.PLAYS_KEY = void 0;
exports.countsAsPlay = countsAsPlay;
exports.listenStep = listenStep;
exports.prune = prune;
exports.parsePlays = parsePlays;
exports.summarize = summarize;
exports.overTime = overTime;
exports.byHour = byHour;
exports.change = change;
exports.mergePlays = mergePlays;
exports.PLAYS_KEY = 'frost:plays';
const DAY = 86_400_000;
exports.KEEP_DAYS = 400;
function countsAsPlay(listened, duration) {
    if (duration > 0 && duration < 30)
        return false;
    const need = duration > 0 ? Math.min(240, duration / 2) : 240;
    return listened >= need;
}
function listenStep(last, now) {
    if (last === null)
        return { add: 0, restart: false };
    if (now < 3 && last - now > 10)
        return { add: 0, restart: true };
    const d = now - last;
    return { add: d > 0 && d < 1.5 ? d : 0, restart: false };
}
function prune(plays, now) {
    return plays.filter((p) => p.t >= now - exports.KEEP_DAYS * DAY);
}
function parsePlays(v) {
    if (!Array.isArray(v))
        return [];
    return v.filter((p) => !!p && typeof p === 'object' && typeof p.t === 'number' && typeof p.title === 'string' && typeof p.artist === 'string' && typeof p.s === 'number').map((p) => ({ t: p.t, title: p.title, artist: p.artist, art: typeof p.art === 'string' ? p.art : null, s: p.s }));
}
const midnight = (t, ahead = 0) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + ahead).getTime();
};
const dayOf = (t) => Math.round(midnight(t) / DAY);
function summarize(all, days, now, top = 5) {
    const plays = all.filter((p) => p.t > now - days * DAY && p.t <= now);
    const songs = new Map();
    const artists = new Map();
    for (const p of plays) {
        const sk = `${p.title}\u0000${p.artist}`.toLowerCase();
        const song = songs.get(sk) ?? { title: p.title, artist: p.artist, art: p.art, plays: 0 };
        song.plays++;
        song.art ??= p.art;
        songs.set(sk, song);
        const ak = p.artist.toLowerCase();
        if (!ak)
            continue;
        const a = artists.get(ak) ?? { artist: p.artist, plays: 0, minutes: 0 };
        a.plays++;
        a.minutes += p.s / 60;
        artists.set(ak, a);
    }
    const playedDays = new Set(all.map((p) => dayOf(p.t)));
    let day = dayOf(now);
    if (!playedDays.has(day))
        day--;
    let streak = 0;
    while (playedDays.has(day - streak))
        streak++;
    const byPlays = (a, b) => b.plays - a.plays;
    return {
        plays: plays.length,
        minutes: Math.round(plays.reduce((m, p) => m + p.s, 0) / 60),
        streak,
        topSongs: [...songs.values()].sort(byPlays).slice(0, top),
        topArtists: [...artists.values()]
            .sort((a, b) => b.plays - a.plays || b.minutes - a.minutes)
            .slice(0, top)
            .map((a) => ({ ...a, minutes: Math.round(a.minutes) })),
    };
}
const minutesOf = (plays) => Math.round(plays.reduce((s, p) => s + p.s, 0) / 60);
function overTime(all, days, now) {
    const past = all.filter((p) => p.t <= now);
    const first = past.reduce((m, p) => Math.min(m, p.t), now);
    const span = Math.min(days, dayOf(now) - dayOf(first) + 1);
    const shown = days > 60 ? Math.max(7, span) : days;
    const size = shown > 45 ? 7 : 1;
    const count = Math.ceil(shown / size);
    return Array.from({ length: count }, (_, i) => {
        const from = midnight(now, 1 - (count - i) * size);
        const to = midnight(now, 1 - (count - i - 1) * size);
        return { from, days: size, minutes: minutesOf(past.filter((p) => p.t >= from && p.t < to)) };
    });
}
function byHour(all, days, now) {
    const hours = Array.from({ length: 24 }, () => []);
    for (const p of all)
        if (p.t > now - days * DAY && p.t <= now)
            hours[new Date(p.t).getHours()].push(p);
    return hours.map(minutesOf);
}
function change(all, days, now) {
    const start = now - days * DAY;
    if (!all.some((p) => p.t <= start - days * DAY))
        return null;
    const within = (from, to) => minutesOf(all.filter((p) => p.t > from && p.t <= to));
    return within(start, now) - within(start - days * DAY, start);
}
function mergePlays(a, b) {
    const seen = new Map();
    for (const p of [...a, ...b])
        seen.set(`${p.t}\u0000${p.title}`, p);
    return [...seen.values()].sort((x, y) => x.t - y.t);
}

},
"content/room.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Room = void 0;
const art_ts_1 = __r("shared/art.ts");
const spring_ts_1 = __r("shared/spring.ts");
const backdrop_ts_1 = __r("content/backdrop.ts");
const deck_ts_1 = __r("content/deck.ts");
const dom_ts_1 = __r("content/dom.ts");
const live_line_ts_1 = __r("content/live-line.ts");
const lyrics_ts_1 = __r("content/lyrics.ts");
const sung_line_ts_1 = __r("content/sung-line.ts");
const track_ts_1 = __r("content/track.ts");
const visualizer_ts_1 = __r("content/visualizer.ts");
const IDLE_MS = 3500;
const REACH = 2;
const QUEUE_ROWS = 40;
const QUICK_SPEEDS = [1, 1.25, 1.5, 0.75];
const BACK_MS = 2500;
const CARRY = (0, spring_ts_1.spring)(120, 19);
class Room {
    lyrics;
    saveReadings;
    practice;
    showKeys;
    root = null;
    els;
    deck;
    line;
    lyricsView = null;
    lyricsOn = false;
    lyricsMode = false;
    queueShown = false;
    backdrop = new backdrop_ts_1.Backdrop({ class: 'frst-room-bg' });
    viz = new visualizer_ts_1.Visualizer();
    covers = 'tilt';
    onStage = new Map();
    slots = new WeakMap();
    lastFocus = null;
    release = null;
    wentBack = -Infinity;
    idleTimer = 0;
    carried = null;
    wake = null;
    wakeAsked = false;
    shown = false;
    constructor(lyrics, saveReadings, practice, showKeys) {
        this.lyrics = lyrics;
        this.saveReadings = saveReadings;
        this.practice = practice;
        this.showKeys = showKeys;
        this.deck = new deck_ts_1.Deck({
            play: () => (0, track_ts_1.press)('play'),
            prev: () => {
                this.wentBack = performance.now();
                (0, track_ts_1.press)('prev');
            },
            next: () => (0, track_ts_1.press)('next'),
            like: () => {
                this.deck.expectLike();
                (0, track_ts_1.like)();
            },
            section: () => this.practice.mark(),
            speed: () => {
                const i = QUICK_SPEEDS.indexOf(this.practice.speed);
                this.practice.setSpeed(QUICK_SPEEDS[(i + 1) % QUICK_SPEEDS.length]);
            },
            lyrics: () => this.setLyricsMode(!this.lyricsMode),
            queue: () => this.setQueueShown(!this.queueShown),
            screen: () => this.toggleScreen(),
        }, (seconds) => (this.lyricsOn ? this.lyrics.wordsAt(seconds) : ''));
        this.line = new live_line_ts_1.LiveLine(lyrics, (now) => this.root?.classList.toggle('has-line', !!now));
        document.addEventListener('keydown', (e) => this.onKey(e), true);
        document.addEventListener('play', () => this.playState(), true);
        document.addEventListener('pause', () => this.playState(), true);
        document.addEventListener('fullscreenchange', () => this.screenState());
        document.addEventListener('visibilitychange', () => this.keepAwake());
    }
    get isOpen() {
        return this.shown;
    }
    setCovers(c) {
        this.covers = c;
        if (this.root) {
            this.root.dataset.covers = c;
            if (this.isOpen)
                this.renderFlow();
        }
    }
    toggle() {
        if (this.isOpen)
            this.close();
        else
            this.open();
    }
    setVisualizer(on) {
        this.viz.setEnabled(on);
    }
    setLyricsEnabled(on) {
        this.lyricsOn = on;
        if (!on)
            this.setLyricsMode(false);
        this.deck.setOffered('lyrics', on);
        this.syncLine();
    }
    syncLine() {
        this.line.setOn(this.shown && this.lyricsOn && !this.lyricsMode);
    }
    setLyricsMode(on) {
        this.lyricsMode = on && this.lyricsOn;
        this.deck.setPressed('lyrics', this.lyricsMode);
        this.syncLine();
        if (!this.root)
            return;
        const turned = this.root.classList.contains('is-lyrics') !== this.lyricsMode;
        const from = turned && this.isOpen ? this.els.flow.getBoundingClientRect() : null;
        this.root.classList.toggle('is-lyrics', this.lyricsMode);
        if (this.lyricsMode) {
            this.lyricsView ??= new lyrics_ts_1.LyricsView(this.lyrics, this.saveReadings);
            if (!this.lyricsView.el.isConnected)
                this.els.stage.append(this.lyricsView.el);
        }
        if (this.isOpen)
            this.renderFlow();
        if (from)
            this.carry(from);
    }
    carry(from) {
        this.carried?.cancel();
        const to = this.els.flow.getBoundingClientRect();
        if ((0, sung_line_ts_1.calm)() || !from.width || !to.width)
            return;
        const x = from.left + from.width / 2 - (to.left + to.width / 2);
        const y = from.top + from.height / 2 - (to.top + to.height / 2);
        this.carried = this.els.flow.animate({ translate: [`${x}px ${y}px`, '0 0'], scale: [String(from.width / to.width), '1'] }, { duration: CARRY.ms, easing: CARRY.easing });
        if (this.lyricsMode)
            this.lyricsView?.el.animate({ opacity: [0, 1], translate: ['48px 0', '0 0'] }, { duration: CARRY.ms, easing: CARRY.easing, delay: 90, fill: 'backwards' });
    }
    setQueueShown(on) {
        this.queueShown = on;
        this.root?.classList.toggle('is-queue', on);
        this.deck.setPressed('queue', on);
        this.els.queue.inert = !on;
        if (on)
            this.renderQueue();
    }
    open(mode) {
        this.build();
        this.setLyricsMode(mode === 'lyrics' || this.lyricsMode);
        const root = this.root;
        if (!this.shown) {
            this.lastFocus = document.activeElement;
            this.release = (0, dom_ts_1.holdFocus)(root);
        }
        this.shown = true;
        root.hidden = false;
        this.deck.seek.setOn(true);
        this.syncLine();
        this.update((0, track_ts_1.readTrack)());
        this.practiceState();
        this.likeState();
        document.documentElement.classList.add('frst-room-open');
        requestAnimationFrame(() => root.classList.add('is-open'));
        this.viz.setVisible(true);
        this.stir();
        root.focus({ preventScroll: true });
    }
    close() {
        if (!this.root || !this.isOpen)
            return;
        const root = this.root;
        this.shown = false;
        window.clearTimeout(this.idleTimer);
        root.classList.remove('is-open', 'is-idle');
        document.documentElement.classList.remove('frst-room-open');
        this.viz.setVisible(false);
        if (document.fullscreenElement)
            void document.exitFullscreen();
        window.setTimeout(() => {
            if (this.shown)
                return;
            root.hidden = true;
            this.deck.seek.setOn(false);
            this.syncLine();
        }, 420);
        this.release?.();
        this.release = null;
        if (this.lastFocus instanceof HTMLElement)
            this.lastFocus.focus({ preventScroll: true });
    }
    update(track) {
        if (!this.root)
            return;
        const back = performance.now() - this.wentBack < BACK_MS;
        this.deck.setTrack(track?.title || 'Nothing playing', [track?.artist, track?.album].filter(Boolean).join(' · ') || 'Play something on YouTube Music', back ? -1 : 1);
        this.backdrop.set(track?.art ?? null);
        if (this.isOpen) {
            this.renderFlow();
            window.setTimeout(() => {
                if (!this.isOpen)
                    return;
                this.renderFlow();
                this.renderQueue();
            }, 900);
        }
        this.playState();
    }
    likeState() {
        if (this.isOpen)
            this.deck.setLiked((0, track_ts_1.likeState)());
    }
    practiceState() {
        if (!this.isOpen)
            return;
        this.deck.setSection(this.practice.loop);
        this.deck.setSpeed(this.practice.speed);
    }
    build() {
        if (this.root)
            return;
        const round = (label, face, onClick) => {
            const b = (0, dom_ts_1.h)('button', { class: 'frst-key is-round', type: 'button', 'aria-label': label, title: label }, (0, dom_ts_1.icon)(face));
            b.addEventListener('click', onClick);
            return b;
        };
        const flow = (0, dom_ts_1.h)('div', { class: 'frst-flow' });
        const stage = (0, dom_ts_1.h)('div', { class: 'frst-stage' }, flow);
        const queue = (0, dom_ts_1.h)('aside', { class: 'frst-room-queue', 'aria-label': 'Up next', inert: true });
        const line = (0, dom_ts_1.h)('button', { class: 'frst-room-line', type: 'button', 'aria-label': 'Show all the lyrics', title: 'All the lyrics (L)' }, this.line.el);
        line.addEventListener('click', () => this.setLyricsMode(true));
        const root = (0, dom_ts_1.h)('div', { id: 'frst-room', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Listening Room', tabindex: -1, hidden: true }, this.backdrop.el, (0, dom_ts_1.h)('div', { class: 'frst-room-shade' }), this.viz.el, (0, dom_ts_1.h)('header', { class: 'frst-room-top' }, round('Close Listening Room (Esc)', dom_ts_1.ICONS.close, () => this.close()), (0, dom_ts_1.h)('span', { class: 'frst-room-label' }, 'Listening Room · Frost by Apurva'), round('Keyboard shortcuts (I)', dom_ts_1.ICONS.info, () => this.showKeys())), stage, line, queue, this.deck.el);
        root.dataset.covers = this.covers;
        flow.addEventListener('pointermove', (e) => this.leanCover(e));
        flow.addEventListener('pointerleave', () => this.leanCover(null));
        flow.addEventListener('click', (e) => {
            const cover = e.target instanceof Element ? e.target.closest('.frst-cover') : null;
            const slot = cover && this.slots.get(cover);
            if (!slot)
                return;
            if (slot.d === 0)
                (0, track_ts_1.press)('play');
            else if (slot.entry)
                (0, track_ts_1.playEntry)(slot.entry);
        });
        for (const e of ['pointermove', 'pointerdown', 'wheel'])
            root.addEventListener(e, () => this.stir(), { passive: true });
        root.addEventListener('click', (e) => {
            if (e.detail && this.shown)
                root.focus({ preventScroll: true });
        });
        document.body.append(root);
        this.root = root;
        this.els = { stage, flow, queue };
        this.setLyricsMode(this.lyricsMode);
    }
    slotsNow() {
        const track = (0, track_ts_1.readTrack)();
        const { items, current } = (0, track_ts_1.readQueue)();
        const times = new Map();
        const slots = [];
        const reach = this.covers === 'flat' || this.lyricsMode ? 0 : REACH;
        if (current >= 0) {
            for (let d = -reach; d <= reach; d++) {
                const it = items[current + d];
                if (!it)
                    continue;
                const name = `${it.title}\u0000${it.artist}`;
                const n = (times.get(name) ?? 0) + 1;
                times.set(name, n);
                slots.push({ key: `${name}\u0000${n}`, art: d === 0 && track?.art ? track.art : it.art, title: it.title, d, entry: it });
            }
        }
        if (!slots.some((s) => s.d === 0))
            slots.push({ key: `${track?.title ?? ''}\u0000solo`, art: track?.art ?? null, title: track?.title ?? '', d: 0 });
        return slots;
    }
    place(el, d) {
        const side = Math.sign(d);
        const dist = Math.abs(d);
        el.style.transform = d === 0 ? 'translateZ(40px)' : `translateX(${side * (58 + (dist - 1) * 34)}%) translateZ(${-140 * dist}px) rotateY(${-side * 50}deg)`;
        el.style.zIndex = String(10 - dist);
        el.style.setProperty('--frst-dim', String(dist * 0.28));
    }
    renderFlow() {
        const slots = this.slotsNow();
        const keep = new Set(slots.map((s) => s.key));
        for (const [key, el] of this.onStage) {
            if (keep.has(key))
                continue;
            this.onStage.delete(key);
            const was = this.slots.get(el)?.d ?? 0;
            this.place(el, was <= 0 ? -REACH - 1 : REACH + 1);
            el.classList.add('is-away');
            el.inert = true;
            window.setTimeout(() => el.remove(), 700);
        }
        for (const s of slots) {
            let el = this.onStage.get(s.key);
            if (!el) {
                el = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-cover' }, (0, dom_ts_1.h)('span', { class: 'frst-sleeve' }, (0, dom_ts_1.h)('img', { alt: '', draggable: 'false', decoding: 'async' })));
                this.els.flow.append(el);
                if (this.onStage.size && s.d !== 0) {
                    this.place(el, s.d + Math.sign(s.d));
                    el.classList.add('is-away');
                    void el.offsetWidth;
                    el.classList.remove('is-away');
                }
                this.onStage.set(s.key, el);
            }
            this.dress(el, s);
            this.place(el, s.d);
        }
    }
    dress(el, s) {
        const isCur = s.d === 0;
        this.slots.set(el, s);
        el.classList.toggle('is-current', isCur);
        el.setAttribute('aria-label', isCur ? 'Play or pause' : `Play ${s.title}`);
        el.tabIndex = isCur ? 0 : -1;
        if (!isCur)
            el.querySelector('.frst-sleeve').style.transform = '';
        const img = el.querySelector('img');
        const want = s.art ? (0, art_ts_1.artAtSize)(s.art, isCur ? 1200 : 400) : '';
        if (!want)
            img.removeAttribute('src');
        else if (!img.src)
            img.src = want;
        else if (img.src !== want && img.dataset.want !== want) {
            const next = new Image();
            next.onload = () => {
                if (img.dataset.want === want)
                    img.src = want;
            };
            next.src = want;
        }
        img.dataset.want = want;
        const disc = el.querySelector('.frst-disc');
        if (isCur && this.covers === 'vinyl') {
            if (!disc)
                el.prepend(this.disc(s.art));
        }
        else
            disc?.remove();
    }
    disc(art) {
        const disc = (0, dom_ts_1.h)('span', { class: 'frst-disc', 'aria-hidden': 'true' }, (0, dom_ts_1.h)('span', { class: 'frst-disc-spin' }));
        if (art)
            disc.style.setProperty('--frst-label', (0, dom_ts_1.cssUrl)((0, art_ts_1.artAtSize)(art, 300)));
        return disc;
    }
    leanCover(e) {
        if (this.covers === 'flat')
            return;
        const sleeve = this.els.flow.querySelector('.frst-cover.is-current .frst-sleeve');
        if (!sleeve)
            return;
        if (!e || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            sleeve.style.transform = '';
            return;
        }
        const r = sleeve.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        sleeve.style.transform = `rotateX(${((0.5 - py) * 10).toFixed(2)}deg) rotateY(${((px - 0.5) * 14).toFixed(2)}deg)`;
        sleeve.style.setProperty('--frst-gx', `${(px * 100).toFixed(1)}%`);
        sleeve.style.setProperty('--frst-gy', `${(py * 100).toFixed(1)}%`);
    }
    renderQueue() {
        if (!this.queueShown)
            return;
        const { items, current } = (0, track_ts_1.readQueue)();
        const rest = items.slice(current + 1);
        const seconds = rest.reduce((s, q) => s + q.duration, 0);
        const count = `${rest.length} ${rest.length === 1 ? 'song' : 'songs'}${seconds ? `, ${(0, art_ts_1.formatSpan)(seconds)}` : ''}`;
        this.els.queue.replaceChildren((0, dom_ts_1.h)('header', {}, (0, dom_ts_1.h)('h3', {}, 'Up next'), (0, dom_ts_1.h)('span', {}, rest.length ? count : 'Nothing queued')), (0, dom_ts_1.h)('div', { class: 'frst-room-rows' }, ...rest.slice(0, QUEUE_ROWS).map((q) => {
            const img = (0, dom_ts_1.h)('img', { alt: '', loading: 'lazy', decoding: 'async' });
            if (q.art)
                img.src = (0, art_ts_1.artAtSize)(q.art, 120);
            const row = (0, dom_ts_1.h)('button', { type: 'button', 'aria-label': `Play ${q.title} by ${q.artist}` }, img, (0, dom_ts_1.h)('span', { class: 'frst-peek-text' }, (0, dom_ts_1.h)('strong', {}, q.title), (0, dom_ts_1.h)('span', {}, q.artist)), (0, dom_ts_1.h)('span', { class: 'frst-time' }, q.duration ? (0, art_ts_1.formatTime)(q.duration) : ''));
            row.addEventListener('click', () => (0, track_ts_1.playEntry)(q));
            return row;
        })));
    }
    playState() {
        if (!this.root)
            return;
        const playing = (0, track_ts_1.isPlaying)();
        this.root.classList.toggle('is-playing', playing);
        this.deck.setPlaying(playing);
        if (this.isOpen)
            this.stir();
        this.keepAwake();
    }
    stir() {
        if (!this.root || !this.isOpen)
            return;
        this.root.classList.remove('is-idle');
        window.clearTimeout(this.idleTimer);
        this.idleTimer = window.setTimeout(() => {
            const busy = this.root?.querySelector('.frst-deck:hover, .frst-room-top:hover, .frst-room-queue:hover, :focus-visible');
            if (this.isOpen && (0, track_ts_1.isPlaying)() && !busy && !this.deck.seek.isHeld)
                this.root?.classList.add('is-idle');
        }, IDLE_MS);
    }
    toggleScreen() {
        const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        change.catch((err) => console.warn('Frost: could not change full screen', err));
    }
    screenState() {
        if (!this.root)
            return;
        this.deck.setScreen(!!document.fullscreenElement);
        this.keepAwake();
    }
    keepAwake() {
        const wanted = () => this.isOpen && (0, track_ts_1.isPlaying)() && !!document.fullscreenElement && !document.hidden;
        if (!wanted()) {
            void this.wake?.release();
            this.wake = null;
            return;
        }
        if (this.wakeAsked || (this.wake && !this.wake.released) || !navigator.wakeLock)
            return;
        this.wakeAsked = true;
        navigator.wakeLock
            .request('screen')
            .then((w) => {
            if (wanted())
                this.wake = w;
            else
                void w.release();
        })
            .catch((err) => console.warn('Frost: the screen may dim while music plays', err))
            .finally(() => (this.wakeAsked = false));
    }
    onKey(e) {
        if ((0, dom_ts_1.isTypingTarget)(e.target) && !this.deck.seek.owns(e.target))
            return;
        if (e.altKey && e.shiftKey && e.code === 'KeyL') {
            e.preventDefault();
            e.stopPropagation();
            this.toggle();
            return;
        }
        if (!this.isOpen || !(e.target === document.body || this.root?.contains(e.target)))
            return;
        this.stir();
        if (e.metaKey || e.ctrlKey || e.altKey)
            return;
        const target = e.target;
        if (e.code === 'Space' && target.closest('button:focus-visible'))
            return void e.stopPropagation();
        if (e.code.startsWith('Arrow') && this.deck.seek.owns(target))
            return void e.stopPropagation();
        const nudge = (s) => (0, track_ts_1.seek)(((0, track_ts_1.media)()?.currentTime ?? 0) + s);
        const tap = (k) => this.deck.press(k, true);
        const keys = {
            Escape: () => (this.queueShown ? this.setQueueShown(false) : this.close()),
            Space: () => tap('play'),
            ArrowLeft: () => (e.shiftKey ? nudge(-5) : tap('prev')),
            ArrowRight: () => (e.shiftKey ? nudge(5) : tap('next')),
            KeyL: () => this.lyricsOn && tap('lyrics'),
            KeyQ: () => tap('queue'),
            KeyF: () => tap('screen'),
            KeyI: () => this.showKeys(),
        };
        const fn = keys[e.code];
        if (fn) {
            e.preventDefault();
            e.stopPropagation();
            fn();
        }
    }
}
exports.Room = Room;

},
"content/deck.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Deck = void 0;
const practice_ts_1 = __r("shared/practice.ts");
const commands_ts_1 = __r("content/commands.ts");
const dom_ts_1 = __r("content/dom.ts");
const glyphs_ts_1 = __r("content/glyphs.ts");
const seek_bar_ts_1 = __r("content/seek-bar.ts");
class Deck {
    run;
    el;
    seek;
    title = (0, dom_ts_1.h)('h2', { class: 'frst-deck-title' });
    sub = (0, dom_ts_1.h)('p', { class: 'frst-deck-sub' });
    speedFace = (0, dom_ts_1.h)('span', { class: 'frst-roll' }, (0, dom_ts_1.h)('span', {}, '1×'));
    keys;
    speed = 1;
    constructor(run, wordsAt) {
        this.run = run;
        const key = (name, label, cls, ...face) => {
            const b = (0, dom_ts_1.h)('button', { class: `frst-key ${cls}`, type: 'button', 'aria-label': label, title: label }, ...face);
            b.addEventListener('click', () => this.press(name));
            return b;
        };
        this.keys = {
            like: key('like', 'Like', 'is-tool is-like', (0, glyphs_ts_1.heartGlyph)()),
            prev: key('prev', 'Previous (←)', 'is-skip', (0, glyphs_ts_1.skipGlyph)(true)),
            play: key('play', 'Play (Space)', 'is-play', (0, glyphs_ts_1.playGlyph)()),
            next: key('next', 'Next (→)', 'is-skip', (0, glyphs_ts_1.skipGlyph)()),
            section: key('section', 'Repeat a section', 'is-tool is-section', (0, dom_ts_1.h)('b', {}, 'A'), (0, dom_ts_1.h)('span', { class: 'frst-ab' }, (0, dom_ts_1.h)('i')), (0, dom_ts_1.h)('b', {}, 'B')),
            speed: key('speed', 'Speed', 'is-tool is-speed', this.speedFace),
            lyrics: key('lyrics', 'Lyrics (L)', 'is-tool', (0, glyphs_ts_1.wordsGlyph)()),
            queue: key('queue', 'Up next (Q)', 'is-tool', (0, glyphs_ts_1.queueGlyph)()),
            screen: key('screen', 'Full screen (F)', 'is-tool', (0, glyphs_ts_1.screenGlyph)()),
        };
        const k = this.keys;
        for (const name of ['like', 'section', 'lyrics', 'queue'])
            k[name].setAttribute('aria-pressed', 'false');
        this.seek = new seek_bar_ts_1.SeekBar(wordsAt);
        this.el = (0, dom_ts_1.h)('footer', { class: 'frst-room-dock' }, (0, dom_ts_1.h)('div', { class: 'frst-deck' }, (0, dom_ts_1.h)('div', { class: 'frst-deck-now' }, (0, dom_ts_1.h)('div', { class: 'frst-deck-words' }, this.title, this.sub), k.like), (0, dom_ts_1.h)('div', { class: 'frst-deck-keys', role: 'group', 'aria-label': 'Playback' }, k.prev, k.play, k.next), (0, dom_ts_1.h)('div', { class: 'frst-deck-tools', role: 'group', 'aria-label': 'Tools' }, k.section, k.speed, k.lyrics, k.queue, k.screen), this.seek.el));
        (0, glyphs_ts_1.followPointer)(this.el);
        new ResizeObserver(() => this.measure()).observe(this.title);
    }
    press(name, byKey = false) {
        const b = this.keys[name];
        (0, glyphs_ts_1.runPress)(b, byKey);
        if (name === 'prev' || name === 'next')
            (0, glyphs_ts_1.runSkip)(b);
        this.run[name]();
    }
    setTrack(title, sub, dir) {
        (0, glyphs_ts_1.roll)(this.title, title, dir, 'x');
        (0, glyphs_ts_1.roll)(this.sub, sub, dir, 'x');
        this.measure();
    }
    setPlaying(on) {
        const b = this.keys.play;
        b.classList.toggle('is-on', on);
        b.title = on ? 'Pause (Space)' : 'Play (Space)';
        b.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }
    setLiked(liked) {
        const b = this.keys.like;
        b.disabled = liked === null;
        if (b.getAttribute('aria-pressed') === String(!!liked))
            return;
        b.setAttribute('aria-pressed', String(!!liked));
        b.title = liked ? 'Remove like' : 'Like';
        b.setAttribute('aria-label', 'Like');
        if (performance.now() - this.likedAt < 1500)
            (0, glyphs_ts_1.runHeart)(b, !!liked);
    }
    likedAt = -Infinity;
    expectLike() {
        this.likedAt = performance.now();
    }
    setSection(loop) {
        const { a, b } = loop;
        const btn = this.keys.section;
        btn.setAttribute('aria-pressed', String(a !== null));
        btn.classList.toggle('is-waiting', a !== null && b === null);
        btn.title = `${a === null ? 'Repeat a section: press at its start' : b === null ? 'Now press at its end' : 'Stop repeating'} (${(0, commands_ts_1.altShift)('R')})`;
        btn.setAttribute('aria-label', btn.title);
        this.seek.setSection(loop);
    }
    setSpeed(speed) {
        const label = (0, practice_ts_1.formatSpeed)(speed);
        (0, glyphs_ts_1.roll)(this.speedFace, label, speed >= this.speed ? 1 : -1);
        this.speed = speed;
        this.keys.speed.title = `Speed: ${label}. Click to change`;
        this.keys.speed.setAttribute('aria-label', this.keys.speed.title);
        this.keys.speed.classList.toggle('is-on', speed !== 1);
    }
    setPressed(name, on) {
        this.keys[name].setAttribute('aria-pressed', String(on));
    }
    setOffered(name, on) {
        this.keys[name].hidden = !on;
    }
    setScreen(full) {
        const b = this.keys.screen;
        b.classList.toggle('is-on', full);
        b.title = full ? 'Leave full screen (F)' : 'Full screen (F)';
        b.setAttribute('aria-label', b.title);
    }
    measure() {
        const words = this.title.lastElementChild;
        const over = words ? words.scrollWidth - this.title.clientWidth : 0;
        this.title.classList.toggle('is-long', over > 4);
        this.title.style.setProperty('--over', `${-over}px`);
        this.title.style.setProperty('--glide', `${6 + over / 22}s`);
    }
}
exports.Deck = Deck;

},
"content/visualizer.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Visualizer = void 0;
const dom_ts_1 = __r("content/dom.ts");
const track_ts_1 = __r("content/track.ts");
let graph = null;
let hooking = null;
async function hook() {
    const el = (0, track_ts_1.media)();
    if (!el)
        return null;
    if (graph)
        return graph.el === el ? graph : null;
    if (!el.currentSrc.startsWith('blob:'))
        return null;
    if (!navigator.userActivation.hasBeenActive)
        return null;
    const ctx = new AudioContext();
    await ctx.resume();
    if (ctx.state !== 'running') {
        await ctx.close();
        return null;
    }
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;
    ctx.createMediaElementSource(el).connect(analyser);
    analyser.connect(ctx.destination);
    ctx.addEventListener('statechange', () => {
        if (ctx.state === 'suspended' && (0, track_ts_1.isPlaying)())
            void ctx.resume();
    });
    graph = { ctx, analyser, el };
    return graph;
}
const BARS = 48;
class Visualizer {
    el;
    enabled = false;
    visible = false;
    raf = 0;
    bins = null;
    accent = '#9db4ff';
    onPlay = () => this.start();
    constructor() {
        this.el = (0, dom_ts_1.h)('canvas', { class: 'frst-viz', 'aria-hidden': 'true' });
        document.addEventListener('play', this.onPlay, true);
    }
    setEnabled(on) {
        this.enabled = on;
        this.el.hidden = !on;
        this.start();
    }
    setVisible(on) {
        this.visible = on;
        this.start();
    }
    start() {
        if (this.raf || !this.enabled || !this.visible || !(0, track_ts_1.isPlaying)())
            return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;
        hooking ??= hook().finally(() => {
            hooking = null;
        });
        void hooking
            .then((g) => {
            if (!g || this.raf)
                return;
            this.bins = new Uint8Array(g.analyser.frequencyBinCount);
            this.accent = getComputedStyle(document.documentElement).getPropertyValue('--frst-accent').trim() || this.accent;
            const step = () => {
                this.raf = 0;
                if (!this.enabled || !this.visible || !(0, track_ts_1.isPlaying)())
                    return this.clear();
                this.draw(g.analyser);
                this.raf = requestAnimationFrame(step);
            };
            this.raf = requestAnimationFrame(step);
        })
            .catch((err) => console.warn('Frost: the visualizer could not tap the audio', err));
    }
    clear() {
        this.el.getContext('2d')?.clearRect(0, 0, this.el.width, this.el.height);
    }
    draw(analyser) {
        const c = this.el;
        const dpr = window.devicePixelRatio || 1;
        const w = Math.round(c.clientWidth * dpr);
        const hgt = Math.round(c.clientHeight * dpr);
        if (!w || !hgt)
            return;
        if (c.width !== w || c.height !== hgt) {
            c.width = w;
            c.height = hgt;
        }
        const g = c.getContext('2d');
        if (!g || !this.bins)
            return;
        analyser.getByteFrequencyData(this.bins);
        g.clearRect(0, 0, w, hgt);
        const grad = g.createLinearGradient(0, hgt, 0, 0);
        grad.addColorStop(0, this.accent);
        grad.addColorStop(1, 'transparent');
        g.fillStyle = grad;
        const usable = Math.floor(this.bins.length * 0.62);
        const slot = w / (BARS * 2);
        const barW = slot * 0.56;
        for (let i = 0; i < BARS; i++) {
            const v = this.bins[Math.floor((i / BARS) ** 1.4 * usable)] / 255;
            const bh = Math.max(2 * dpr, v * v * hgt);
            for (const x of [w / 2 + i * slot, w / 2 - (i + 1) * slot]) {
                g.beginPath();
                g.roundRect(x + (slot - barW) / 2, hgt - bh, barW, bh, barW / 2);
                g.fill();
            }
        }
    }
}
exports.Visualizer = Visualizer;

},
"content/shortcut-sheet.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShortcutSheet = void 0;
const shortcuts_ts_1 = __r("shared/shortcuts.ts");
const commands_ts_1 = __r("content/commands.ts");
const dom_ts_1 = __r("content/dom.ts");
class ShortcutSheet {
    ask;
    edit;
    globals = (0, dom_ts_1.h)('section');
    closer = (0, dom_ts_1.h)('button', { class: 'frst-keys-close', type: 'button', 'aria-label': 'Close', title: 'Close (Esc)' }, (0, dom_ts_1.icon)(dom_ts_1.ICONS.close));
    el;
    release = null;
    before = null;
    constructor(ask, edit) {
        this.ask = ask;
        this.edit = edit;
        const sheet = (0, dom_ts_1.h)('div', { class: 'frst-keys-sheet' }, (0, dom_ts_1.h)('header', {}, (0, dom_ts_1.h)('h2', { id: 'frst-keys-title' }, 'Keyboard shortcuts'), this.closer), (0, dom_ts_1.h)('div', { class: 'frst-keys-groups' }, group('In the Listening Room', (0, shortcuts_ts_1.roomShortcuts)(commands_ts_1.isMac)), (0, dom_ts_1.h)('div', {}, group('On the YouTube Music page', (0, shortcuts_ts_1.pageShortcuts)(commands_ts_1.isMac)), group('In the mini player', shortcuts_ts_1.miniShortcuts)), this.globals));
        this.el = (0, dom_ts_1.h)('div', { id: 'frst-keys', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'frst-keys-title', tabindex: -1, hidden: true }, sheet);
        this.closer.addEventListener('click', () => this.close());
        this.el.addEventListener('pointerdown', (e) => {
            if (e.target === this.el)
                this.close();
        });
        this.el.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key !== 'Escape' && e.code !== 'KeyI')
                return;
            e.preventDefault();
            this.close();
        });
    }
    get isOpen() {
        return this.release !== null;
    }
    open() {
        if (this.isOpen)
            return;
        document.body.append(this.el);
        this.before = document.activeElement;
        this.release = (0, dom_ts_1.holdFocus)(this.el);
        this.el.hidden = false;
        this.el.focus({ preventScroll: true });
        this.list([]);
        void this.ask().then((all) => this.list(all));
    }
    close() {
        this.release?.();
        this.release = null;
        this.el.hidden = true;
        if (this.before instanceof HTMLElement)
            this.before.focus({ preventScroll: true });
    }
    list(all) {
        const change = (0, dom_ts_1.h)('button', { type: 'button', class: 'frst-keys-edit' }, 'Change these…');
        change.addEventListener('click', () => {
            this.close();
            this.edit();
        });
        this.globals.replaceChildren((0, dom_ts_1.h)('h3', {}, 'From any app'), (0, dom_ts_1.h)('dl', {}, ...all.map((s) => row(s.does, s.keys ? [(0, shortcuts_ts_1.caps)(s.keys)] : []))), change);
    }
}
exports.ShortcutSheet = ShortcutSheet;
function group(title, list) {
    return (0, dom_ts_1.h)('section', {}, (0, dom_ts_1.h)('h3', {}, title), (0, dom_ts_1.h)('dl', {}, ...list.map((s) => row(s.does, s.keys))));
}
function row(does, keys) {
    const choices = keys.map((k) => (0, dom_ts_1.h)('span', { class: 'frst-caps' }, ...k.map((c) => (0, dom_ts_1.h)('kbd', {}, c))));
    return (0, dom_ts_1.h)('div', {}, (0, dom_ts_1.h)('dt', {}, does), (0, dom_ts_1.h)('dd', {}, ...(choices.length ? choices : ['Not set'])));
}

},
"content/sleep.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SleepTimer = void 0;
const sleep_ts_1 = __r("shared/sleep.ts");
const track_ts_1 = __r("content/track.ts");
class SleepTimer {
    onChange;
    state = { mode: 'off' };
    timer = 0;
    fadeFrom = null;
    trackKey = null;
    lastLeft = null;
    constructor(onChange) {
        this.onChange = onChange;
    }
    set(choice) {
        this.restoreVolume();
        this.state = (0, sleep_ts_1.startSleep)(choice, Date.now());
        this.trackKey = (0, track_ts_1.readTrack)()?.key ?? null;
        this.lastLeft = null;
        window.clearInterval(this.timer);
        this.timer = this.state.mode === 'off' ? 0 : window.setInterval(() => this.tick(), 250);
        this.onChange();
    }
    left() {
        return (0, sleep_ts_1.sleepLeft)(this.state, Date.now(), this.trackLeft());
    }
    trackLeft() {
        const m = (0, track_ts_1.media)();
        if (!m || !Number.isFinite(m.duration) || m.duration <= 0)
            return null;
        return ((m.duration - m.currentTime) / (m.playbackRate || 1)) * 1000;
    }
    tick() {
        const key = (0, track_ts_1.readTrack)()?.key ?? null;
        if (this.state.mode === 'track' && key !== this.trackKey) {
            if (this.lastLeft !== null && this.lastLeft < 3000)
                return this.finish();
            this.trackKey = key;
        }
        const left = this.left();
        this.lastLeft = left;
        if (left === null)
            return;
        const m = (0, track_ts_1.media)();
        if (left <= 600)
            return this.finish();
        if (!m || !(0, track_ts_1.isPlaying)())
            return;
        const f = (0, sleep_ts_1.fadeFactor)(left);
        if (f < 1) {
            this.fadeFrom ??= m.volume;
            m.volume = this.fadeFrom * f;
        }
    }
    finish() {
        if ((0, track_ts_1.isPlaying)())
            (0, track_ts_1.press)('play');
        window.setTimeout(() => this.restoreVolume(), 400);
        window.clearInterval(this.timer);
        this.timer = 0;
        this.state = { mode: 'off' };
        this.onChange();
    }
    restoreVolume() {
        const m = (0, track_ts_1.media)();
        if (m && this.fadeFrom !== null)
            m.volume = this.fadeFrom;
        this.fadeFrom = null;
    }
}
exports.SleepTimer = SleepTimer;

},
"content/tilt.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tilt = void 0;
const TARGETS = 'ytmusic-two-row-item-renderer .image-wrapper, ytmusic-player-page ytmusic-player#player';
class Tilt {
    on = false;
    current = null;
    frame = 0;
    last = null;
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    constructor() {
        document.addEventListener('pointermove', (e) => this.move(e), { passive: true });
        document.addEventListener('pointerleave', () => this.release(), { passive: true });
    }
    setEnabled(on) {
        this.on = on;
        if (!on)
            this.release();
    }
    move(e) {
        if (!this.on || this.reduce.matches || e.pointerType === 'touch')
            return;
        this.last = e;
        if (!this.frame)
            this.frame = requestAnimationFrame(() => this.apply());
    }
    apply() {
        this.frame = 0;
        const e = this.last;
        if (!e)
            return;
        const target = e.target instanceof Element ? e.target.closest(TARGETS) : null;
        if (target !== this.current)
            this.release();
        if (!target)
            return;
        if (target.id === 'player' && document.querySelector('ytmusic-player-page[player-page-ui-state*="VIDEO"]'))
            return;
        this.current = target;
        const r = target.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const max = target.id === 'player' ? 5 : 12;
        const lift = target.id === 'player' ? 1.01 : 1.04;
        target.classList.remove('frst-untilt');
        target.classList.add('frst-tilt');
        target.style.transform = `perspective(800px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) scale(${lift})`;
        target.style.setProperty('--frst-gx', `${(px * 100).toFixed(1)}%`);
        target.style.setProperty('--frst-gy', `${(py * 100).toFixed(1)}%`);
    }
    release() {
        const el = this.current;
        this.current = null;
        if (!el)
            return;
        el.classList.remove('frst-tilt');
        el.classList.add('frst-untilt');
        el.style.removeProperty('transform');
        el.style.removeProperty('--frst-gx');
        el.style.removeProperty('--frst-gy');
        window.setTimeout(() => el.classList.remove('frst-untilt'), 560);
    }
}
exports.Tilt = Tilt;

}}, got = {};
const __r = (n) => { if (!got[n]) { got[n] = {}; Object.defineProperty(got[n], '__esModule', { value: true }); defs[n](got[n], __r); } return got[n]; };
__r("background/index.ts");
__r("content/page.ts");
__r("content/index.ts");
window.__frost.mods = { lyrics: __r('shared/lyrics.ts'), phrase: __r('shared/phrase.ts'), file: __r('shared/lyricsfile.ts'), glyphs: __r('content/glyphs.ts') };
for (const c of [...document.documentElement.classList]) if (c.startsWith('fro' + 'st-')) document.documentElement.classList.remove(c); return 'started';
})()