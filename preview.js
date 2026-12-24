(() => {
  document.querySelectorAll('#frost-backdrop,#frost-caption,#frost-peek,#frost-room,.frost-dock-btn,.frost-sleep-chip').forEach((e) => e.remove());
  const css = document.createElement('style');
  css.textContent = '#guide-content ytmusic-guide-section-renderer:nth-of-type(n+2), ytmusic-settings-button, #right-content yt-img-shadow, ytmusic-carousel-shelf-basic-header-renderer .strapline { visibility: hidden !important }';
  document.head.append(css);
  window.__errs = [];
  addEventListener('error', (e) => __errs.push(e.message));
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const t = (s) => `[${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`;
  const words = [[4, 'Placeholder words, a line made up for testing'], [8, 'Every row here was written by hand'], [12, 'None of them belong to any song'], [16, ''], [25, 'They light up one after another'], [29, 'And the ones around them fade'],
    [33, 'शाम ढली तो रंग उड़े'], [37, 'छत पर बैठे हम और तुम'], [41, 'चाय की प्याली, ठंडी हवा'], [45, 'बातों में ही रात हो गई'], [49, 'The end of the placeholder words']];
  const real = window.fetch;
  window.fetch = function (u, ...a) {
    const s = typeof u === 'string' ? u : u?.url || String(u);
    if (!s.startsWith('https://lrclib.net')) return real.call(this, u, ...a);
    const p = new URL(s).searchParams;
    return Promise.resolve(new Response(JSON.stringify([{ trackName: p.get('track_name') || '', artistName: p.get('artist_name') || '', duration: 0, instrumental: false, plainLyrics: null, syncedLyrics: words.map(([s, w]) => t(s) + w).join('\n') }])));
  };
  const mute = document.querySelector('ytmusic-player-bar .volume');
  if (mute?.title === 'Mute') mute.click();
})();
(() => {
const listeners = [], stores = { sync: {}, local: {} }, changed = [];
const area = (n) => ({ async get(k) { const s = stores[n]; const ks = k == null ? Object.keys(s) : [].concat(k); return structuredClone(Object.fromEntries(ks.filter((x) => x in s).map((x) => [x, s[x]]))); },
  async set(o) { const ch = {}; for (const [k, v] of Object.entries(structuredClone(o))) { ch[k] = { oldValue: stores[n][k], newValue: v }; stores[n][k] = v; } setTimeout(() => changed.forEach((f) => f(ch, n))); }, async remove(k) { delete stores[n][k]; } });
const ev = (a = []) => ({ addListener: (f) => a.push(f) });
const chrome = { storage: { sync: area('sync'), local: area('local'), onChanged: ev(changed) },
  runtime: { id: 'preview', getManifest: () => ({ version: '2.0.0' }), getURL: (u) => u, onMessage: ev(listeners),
    sendMessage: (msg) => new Promise((res) => { let kept = false; for (const f of listeners) if (f(msg, { id: 'preview', tab: { url: location.href } }, res) === true) kept = true; if (!kept) setTimeout(res, 50); }) },
  commands: { onCommand: ev() }, notifications: { onClicked: ev(), onButtonClicked: ev(), async clear() {}, async create() {} }, tabs: { async create() {}, async query() { return []; } }, windows: {},
  i18n: { detectLanguage: async (t) => { const d = await (await LanguageDetector.create()).detect(t); return { languages: d.slice(0, 2).map((x) => ({ language: x.detectedLanguage, percentage: x.confidence * 100 })) }; } } };
window.__frost = { stores, listeners };
const st = document.createElement('style'); st.id = 'frst-preview-css'; st.textContent = "/*\n * Frost for YouTube Music.\n * Everything is scoped under html.frst-on, which the content script adds once\n * settings load, so turning Frost off restores the stock look without a reload.\n * Palette variables (--frst-bg, --frst-accent, ...) are written to <html> by script.\n */\n\n\n\n\n\n/* ---------- Tokens ---------- */\n\nhtml.frst-on {\n  --frst-ui: Roboto, 'Noto Naskh Arabic UI', Arial, sans-serif;\n  --frst-display: Roboto, Arial, sans-serif;\n  --frst-mono: ui-monospace, 'SF Mono', Menlo, monospace;\n  --frst-radius: 14px;\n  --frst-gap: 12px;\n  --frst-bar-h: 72px;\n  --frst-ease: cubic-bezier(0.22, 1, 0.36, 1);\n\n  /* Glass \"off\": solid surfaces. */\n  --frst-mat: var(--frst-surface);\n  --frst-mat-side: var(--frst-bg);\n  --frst-mat-raised: var(--frst-raised);\n  --frst-filter: none;\n  --frst-edge: inset 0 0 0 0.5px var(--frst-sep);\n  --frst-dock: var(--frst-surface);\n  --frst-bar-fill: var(--frst-bg);\n}\nhtml.frst-glass-regular {\n  --frst-mat: color-mix(in srgb, var(--frst-surface) 66%, transparent);\n  --frst-mat-side: color-mix(in srgb, var(--frst-bg) 55%, transparent);\n  --frst-mat-raised: color-mix(in srgb, var(--frst-raised) 78%, transparent);\n  --frst-filter: blur(30px) saturate(180%);\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.14), inset 0 0 0 0.5px var(--frst-sep);\n  --frst-dock: color-mix(in srgb, var(--frst-surface) 84%, transparent);\n  --frst-bar-fill: color-mix(in srgb, var(--frst-bg) 86%, transparent);\n}\nhtml.frst-glass-clear {\n  --frst-mat: color-mix(in srgb, var(--frst-surface) 34%, transparent);\n  --frst-mat-side: color-mix(in srgb, var(--frst-bg) 30%, transparent);\n  --frst-mat-raised: color-mix(in srgb, var(--frst-raised) 55%, transparent);\n  --frst-filter: blur(24px) saturate(160%) brightness(0.85);\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.22), inset 0 0 0 0.5px rgba(255, 255, 255, 0.08);\n  --frst-dock: color-mix(in srgb, var(--frst-surface) 66%, transparent);\n  --frst-bar-fill: color-mix(in srgb, var(--frst-bg) 72%, transparent);\n}\n\nhtml.frst-type-system {\n  --frst-ui: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, sans-serif;\n  --frst-display: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', Roboto, sans-serif;\n}\nhtml.frst-type-editorial {\n  --frst-ui: 'Frost Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;\n  --frst-display: 'Frost Fraunces', Georgia, serif;\n}\n\n/* ---------- Map YouTube Music's own variables onto the palette ---------- */\n\nhtml.frst-on,\nhtml.frst-on body,\nhtml.frst-on ytmusic-app {\n  --ytmusic-general-background-a: transparent !important;\n  --ytmusic-general-background-c: transparent !important;\n  --ytmusic-brand-background-solid: var(--frst-surface) !important;\n  --ytmusic-player-page-background: transparent !important;\n  --ytmusic-player-bar-background: transparent !important;\n  --ytmusic-nav-bar: var(--frst-mat-side) !important;\n  --ytmusic-search-background: var(--frst-mat-raised) !important;\n  --ytmusic-search-border: var(--frst-sep) !important;\n  --ytmusic-text-primary: var(--frst-text) !important;\n  --ytmusic-text-secondary: var(--frst-text2) !important;\n  --ytmusic-text-disabled: var(--frst-text3) !important;\n  --ytmusic-divider: var(--frst-sep) !important;\n  --ytmusic-call-to-action: var(--frst-accent) !important;\n  --ytmusic-themed-blue: var(--frst-accent) !important;\n  --ytmusic-brand-link-text: var(--frst-accent) !important;\n  --ytmusic-setting-item-toggle-active: var(--frst-accent) !important;\n  --ytmusic-detail-header: transparent !important;\n  --ytmusic-menu-item-focus-background-color: var(--frst-sep) !important;\n  scrollbar-color: color-mix(in srgb, var(--frst-text) 22%, transparent) transparent;\n}\n\nhtml.frst-on body {\n  background: var(--frst-bg) !important;\n  isolation: isolate;\n}\n\n/* ---------- Light appearance ---------- */\n/* YouTube Music only ships dark, so parts of it paint white directly; point those at the palette. */\n\nhtml.frst-light {\n  color-scheme: light;\n}\nhtml.frst-light,\nhtml.frst-light body,\nhtml.frst-light ytmusic-app {\n  --ytmusic-color-white1: var(--frst-text) !important;\n  --ytmusic-color-white1-alpha70: var(--frst-text2) !important;\n  --ytmusic-color-white1-alpha50: var(--frst-text2) !important;\n  --ytmusic-color-white1-alpha30: var(--frst-text3) !important;\n  --ytmusic-color-white1-alpha10: var(--frst-sep) !important;\n  --yt-spec-text-primary: var(--frst-text) !important;\n  --yt-spec-text-secondary: var(--frst-text2) !important;\n  --yt-spec-text-disabled: var(--frst-text3) !important;\n  --yt-spec-icon-active-other: var(--frst-text) !important;\n  --yt-spec-icon-inactive: var(--frst-text2) !important;\n  --yt-spec-icon-disabled: var(--frst-text3) !important;\n  --yt-spec-10-percent-layer: var(--frst-sep) !important;\n  --yt-spec-badge-chip-background: color-mix(in srgb, var(--frst-text) 6%, transparent) !important;\n  --yt-spec-menu-background: var(--frst-raised) !important;\n  --yt-spec-raised-background: var(--frst-raised) !important;\n  --yt-spec-general-background-a: var(--frst-bg) !important;\n  --iron-icon-fill-color: currentColor;\n}\nhtml.frst-light ytmusic-app {\n  color: var(--frst-text);\n}\n/* Parts YouTube Music paints white whatever its colours say. */\nhtml.frst-light .ytSpecButtonShapeNextMono:is(.ytSpecButtonShapeNextText, .ytSpecButtonShapeNextTonal, .ytSpecButtonShapeNextOutline),\nhtml.frst-light #guide-button yt-icon,\nhtml.frst-light ytmusic-menu-popup-renderer yt-icon {\n  color: var(--frst-text) !important;\n}\nhtml.frst-light .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextOutline {\n  border-color: var(--frst-text3) !important;\n}\nhtml.frst-light .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextTonal {\n  background-color: color-mix(in srgb, var(--frst-text) 8%, transparent) !important;\n}\nhtml.frst-light ytmusic-navigation-button-renderer button {\n  background-color: color-mix(in srgb, var(--frst-text) 6%, transparent) !important;\n}\nhtml.frst-light ytmusic-carousel-shelf-renderer :is(.next-items-button, .previous-items-button) {\n  border-color: var(--frst-sep) !important;\n}\nhtml.frst-light ytmusic-responsive-list-item-renderer .index,\nhtml.frst-light yt-checkbox-renderer yt-icon {\n  color: var(--frst-text2) !important;\n}\n/* Album rows have no cover, so their play icon sits on the page itself. */\nhtml.frst-light .left-items:has(> .index) ytmusic-play-button-renderer .icon {\n  color: var(--frst-text) !important;\n}\nhtml.frst-light ytmusic-responsive-header-renderer ytmusic-play-button-renderer .icon {\n  color: var(--frst-bg) !important;\n}\n/* The logo is a picture with white lettering: lay dark lettering of the same shape over it. */\nhtml.frst-light ytmusic-logo a {\n  position: relative;\n}\nhtml.frst-light ytmusic-logo a::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background: linear-gradient(90deg, transparent 36%, var(--frst-text) 36%);\n  -webkit-mask: url('https://music.youtube.com/img/on_platform_logo_dark.svg') 0 0 / 100% 100% no-repeat;\n  mask: url('https://music.youtube.com/img/on_platform_logo_dark.svg') 0 0 / 100% 100% no-repeat;\n}\nhtml.frst-light.frst-glass-clear {\n  --frst-filter: blur(24px) saturate(160%) brightness(1.04);\n}\nhtml.frst-light.frst-glass-regular,\nhtml.frst-light.frst-glass-clear {\n  --frst-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.7), inset 0 0 0 0.5px var(--frst-sep);\n}\n\nhtml.frst-type-system ytmusic-app,\nhtml.frst-type-system ytmusic-app *,\nhtml.frst-type-editorial ytmusic-app,\nhtml.frst-type-editorial ytmusic-app * {\n  font-family: var(--frst-ui) !important;\n}\nhtml.frst-type-system ytmusic-app {\n  -webkit-font-smoothing: antialiased;\n  letter-spacing: -0.005em;\n}\n\n/* ---------- Album backdrop (Frost's own layers) ---------- */\n\n#frst-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: -1;\n  pointer-events: none;\n  overflow: hidden;\n  display: none;\n}\nhtml.frst-on.frst-backdrop #frst-backdrop {\n  display: block;\n}\n/* A tiny canvas, blurred once by script and stretched to fit; see backdrop.ts. */\n.frst-bd-layer {\n  position: absolute;\n  left: -12%;\n  top: -12%;\n  width: 124%;\n  height: 124%;\n  object-fit: cover;\n  opacity: 0;\n  transition: opacity 1.4s var(--frst-ease, ease);\n}\n#frst-backdrop .frst-bd-layer.is-shown {\n  opacity: calc(var(--frst-bd-strength, 0.55) * 0.8);\n}\n#frst-backdrop::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background:\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 45%, transparent), color-mix(in srgb, var(--frst-bg) 82%, transparent) 80%);\n}\n/* The blurred cover drifts slowly, like Apple Music's animated art. */\n@media (prefers-reduced-motion: no-preference) {\n  html.frst-motion .frst-bd-layer {\n    animation: frst-drift 48s ease-in-out infinite alternate;\n  }\n  html.frst-motion .frst-bd-layer + .frst-bd-layer {\n    animation-duration: 56s;\n    animation-direction: alternate-reverse;\n  }\n  /* The light holds still with the music, and costs nothing while it does. Under the room it isn't seen at all. */\n  html:not(.frst-playing) .frst-bd-layer,\n  html.frst-room-open #frst-backdrop .frst-bd-layer {\n    animation-play-state: paused;\n  }\n}\nhtml.frst-page-open #frst-backdrop .frst-bd-layer.is-shown {\n  opacity: calc(var(--frst-bd-strength, 0.55) + 0.2);\n}\nhtml.frst-page-open #frst-backdrop::after {\n  background:\n    radial-gradient(90% 70% at 30% 45%, transparent, color-mix(in srgb, var(--frst-bg) 40%, transparent)),\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 30%, transparent), color-mix(in srgb, var(--frst-bg) 70%, transparent));\n}\n\n/* ---------- App chrome: toolbar and sidebar ---------- */\n\nhtml.frst-on ytmusic-app-layout,\nhtml.frst-on #layout,\nhtml.frst-on ytmusic-browse-response,\nhtml.frst-on ytmusic-section-list-renderer,\nhtml.frst-on ytmusic-search-page,\nhtml.frst-on ytmusic-tabbed-search-results-renderer {\n  background: transparent !important;\n}\n/* YouTube Music's own top shade is half a window tall and repeats down the page, a hard line at every\n   repeat. Its solid page colour used to cover those. */\nhtml.frst-on ytmusic-browse-response .background-gradient {\n  background: none !important;\n}\nhtml.frst-on #background.immersive-background {\n  opacity: 0.4;\n  /* Its own fade ends in the page colour, which Frost makes transparent, so without this it stops in a hard edge. */\n  -webkit-mask-image: linear-gradient(to bottom, #000 30%, transparent);\n  mask-image: linear-gradient(to bottom, #000 30%, transparent);\n}\n/* Frost's album backdrop already fills this role; two blurred covers on top of each other look torn. */\nhtml.frst-on.frst-backdrop #background.immersive-background {\n  display: none !important;\n}\n\nhtml.frst-on #nav-bar-background,\nhtml.frst-on ytmusic-tabs.stuck {\n  background: var(--frst-bar-fill) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  opacity: 1 !important;\n}\nhtml.frst-on ytmusic-tabs.stuck {\n  box-shadow: 0 0.5px 0 var(--frst-sep);\n}\nhtml.frst-on ytmusic-tabs .tab {\n  text-transform: none !important;\n  letter-spacing: 0 !important;\n  font-weight: 600 !important;\n}\nhtml.frst-on #nav-bar-divider {\n  border-color: var(--frst-sep) !important;\n  opacity: 1 !important;\n}\nhtml.frst-on #guide-wrapper,\nhtml.frst-on #mini-guide-background,\nhtml.frst-on #guide-content {\n  background: var(--frst-mat-side) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-color: var(--frst-sep) !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer #endpoint,\nhtml.frst-on ytmusic-guide-entry-renderer tp-yt-paper-item {\n  border-radius: 10px !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer[active] tp-yt-paper-item,\nhtml.frst-on ytmusic-guide-entry-renderer[active] #endpoint {\n  background: color-mix(in srgb, var(--frst-accent) 16%, transparent) !important;\n}\n/* The play disc on a sidebar playlist: keep its icon visible against the disc in both appearances. */\nhtml.frst-on ytmusic-guide-entry-renderer ytmusic-play-button-renderer {\n  --ytmusic-play-button-background-color: var(--frst-text) !important;\n  --ytmusic-play-button-active-background-color: var(--frst-text) !important;\n  --ytmusic-play-button-icon-color: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-guide-entry-renderer ytmusic-play-button-renderer :is(yt-icon, .icon, svg) {\n  color: var(--frst-bg) !important;\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-search-box #input-box,\nhtml.frst-on ytmusic-search-box .search-box {\n  border-radius: 12px !important;\n}\n\n/* The sidebar's keyboard ring, in Frost's colour and with the entry's own corners. */\nhtml.frst-on tp-yt-paper-item.ytmusic-guide-entry-renderer:focus-visible::before {\n  border-color: var(--frst-accent) !important;\n  border-radius: 10px;\n}\n\n/* Menus, dialogs and dropdowns become glass sheets. */\nhtml.frst-on ytmusic-menu-popup-renderer,\nhtml.frst-on ytmusic-multi-page-menu-renderer,\nhtml.frst-on tp-yt-paper-dialog,\nhtml.frst-on ytmusic-search-suggestions-section {\n  background: var(--frst-mat-raised) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: var(--frst-radius) !important;\n  box-shadow: var(--frst-edge), 0 24px 60px -12px rgba(0, 0, 0, 0.6) !important;\n  overflow: hidden;\n}\nhtml.frst-on tp-yt-paper-listbox {\n  background: transparent !important;\n}\n/* Except the search box's: it is the suggestion dropdown's own surface, and see-through it lets the page show behind the list. */\nhtml.frst-on ytmusic-search-box tp-yt-paper-listbox,\nhtml.frst-on ytmusic-search-box #suggestion-list {\n  background: color-mix(in srgb, var(--frst-raised) 94%, transparent) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: 0 0 12px 12px !important;\n  overflow: hidden;\n}\nhtml.frst-on ytmusic-menu-navigation-item-renderer,\nhtml.frst-on ytmusic-menu-service-item-renderer,\nhtml.frst-on ytmusic-toggle-menu-service-item-renderer {\n  border-radius: 8px;\n  margin: 0 6px;\n}\n\n/* Accent on sliders, tabs and chips. */\nhtml.frst-on tp-yt-paper-slider {\n  --paper-slider-active-color: var(--frst-accent) !important;\n  --paper-slider-knob-color: var(--frst-accent) !important;\n  --paper-slider-knob-start-color: var(--frst-accent) !important;\n  --paper-slider-knob-start-border-color: var(--frst-accent) !important;\n  --paper-slider-pin-color: var(--frst-accent) !important;\n  --paper-slider-secondary-color: color-mix(in srgb, var(--frst-text) 26%, transparent) !important;\n  --paper-slider-container-color: color-mix(in srgb, var(--frst-text) 12%, transparent) !important;\n  --paper-progress-active-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-slider #primaryProgress {\n  background: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-slider .slider-knob-inner {\n  background: var(--frst-text) !important;\n  border-color: var(--frst-text) !important;\n}\nhtml.frst-on ytmusic-chip-cloud-chip-renderer a,\nhtml.frst-on ytmusic-chip-cloud-chip-renderer .gradient-box {\n  border-radius: 10px !important;\n}\n\n/* ---------- Cards and covers ---------- */\n\nhtml.frst-on ytmusic-two-row-item-renderer .image-wrapper,\nhtml.frst-on ytmusic-responsive-list-item-renderer ytmusic-thumbnail-renderer,\nhtml.frst-on ytmusic-player-queue-item .thumbnail,\nhtml.frst-on ytmusic-player-queue-item yt-img-shadow {\n  border-radius: 10px !important;\n  overflow: hidden;\n}\nhtml.frst-on ytmusic-two-row-item-renderer .image-wrapper {\n  position: relative;\n  box-shadow: 0 10px 28px -14px rgba(0, 0, 0, 0.8);\n  transform-style: preserve-3d;\n  will-change: transform;\n}\n/* Set by the tilt script on the hovered cover. */\nhtml.frst-on .frst-tilt {\n  transition: transform 140ms ease-out, box-shadow 200ms ease-out !important;\n  box-shadow: 0 22px 44px -18px var(--frst-glow), 0 8px 24px -12px rgba(0, 0, 0, 0.7) !important;\n}\nhtml.frst-on .frst-tilt::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: 3;\n  pointer-events: none;\n  border-radius: inherit;\n  background: radial-gradient(circle at var(--frst-gx, 50%) var(--frst-gy, 0%), rgba(255, 255, 255, 0.28), transparent 55%);\n  mix-blend-mode: soft-light;\n}\nhtml.frst-on .frst-untilt {\n  transition: transform 520ms var(--frst-ease), box-shadow 520ms var(--frst-ease) !important;\n}\n\n/* ---------- Bottom player bar: a floating glass dock ----------\n * Only YouTube Music's own elements are restyled; nothing is replaced, so every\n * control keeps its native behaviour. */\n\nhtml.frst-on #player-bar-background {\n  display: none !important;\n}\nhtml.frst-on ytmusic-player-bar {\n  left: 10px !important;\n  right: 10px !important;\n  bottom: 10px !important;\n  width: auto !important;\n  border-radius: 18px !important;\n  background: var(--frst-dock) !important;\n  -webkit-backdrop-filter: blur(40px) saturate(180%);\n  backdrop-filter: blur(40px) saturate(180%);\n  box-shadow: var(--frst-edge), 0 16px 40px -14px rgba(0, 0, 0, 0.7), 0 2px 6px rgba(0, 0, 0, 0.25) !important;\n}\nhtml.frst-on.frst-glass-off ytmusic-player-bar {\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n}\n/* Keep the last row of every page clear of the floating dock. */\nhtml.frst-on ytmusic-browse-response,\nhtml.frst-on ytmusic-search-page,\nhtml.frst-on ytmusic-library-landing-page {\n  padding-bottom: 24px !important;\n}\n\n/* Progress: a thin line inside the dock's top edge, clear of the rounded corners.\n * The slider draws its line 17px in from its own box, hence the uneven insets. */\nhtml.frst-on ytmusic-player-bar #progress-bar {\n  left: 1px !important;\n  right: 35px !important;\n  width: auto !important;\n  /* Native offset is -16.5px; this puts the line 6px inside the dock's top edge. */\n  transform: translateY(-10.5px) !important;\n  --paper-progress-height: 3px;\n  --paper-slider-height: 3px;\n  --paper-progress-container-color: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n  --paper-progress-secondary-color: color-mix(in srgb, var(--frst-text) 22%, transparent) !important;\n  --paper-slider-container-color: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n  --paper-slider-secondary-color: color-mix(in srgb, var(--frst-text) 22%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #progressContainer {\n  border-radius: 3px;\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #secondaryProgress {\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar #primaryProgress {\n  background: var(--frst-accent) !important;\n}\nhtml.frst-on ytmusic-player-bar #progress-bar .slider-knob-inner {\n  background: var(--frst-text) !important;\n  border-color: var(--frst-text) !important;\n  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);\n  opacity: 0;\n  transition: opacity 160ms ease;\n}\nhtml.frst-on ytmusic-player-bar:hover #progress-bar .slider-knob-inner,\nhtml.frst-on ytmusic-player-bar #progress-bar.dragging .slider-knob-inner,\nhtml.frst-on ytmusic-player-bar #progress-bar:focus-within .slider-knob-inner {\n  opacity: 1;\n}\n\n/* Transport and actions: quiet icons with a soft hover disc. */\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button) {\n  border-radius: 999px !important;\n  transition: background 160ms ease;\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button):hover {\n  background: color-mix(in srgb, var(--frst-text) 10%, transparent);\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button) yt-icon {\n  color: var(--frst-text2);\n}\nhtml.frst-on ytmusic-player-bar yt-icon-button:not(#play-pause-button):hover yt-icon {\n  color: var(--frst-text);\n}\n\n/* Play / pause: a solid round button with the glyph at its natural size. */\nhtml.frst-on ytmusic-player-bar #play-pause-button {\n  width: 44px !important;\n  height: 44px !important;\n  padding: 0 !important;\n  margin: 0 8px !important;\n  border-radius: 50% !important;\n  background: var(--frst-text) !important;\n  box-shadow: 0 4px 14px -4px rgba(0, 0, 0, 0.6);\n  transition: transform 160ms var(--frst-ease);\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button #button {\n  width: 44px !important;\n  height: 44px !important;\n  padding: 0 !important;\n  display: grid !important;\n  place-items: center;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon span,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon div,\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon svg {\n  width: 26px !important;\n  height: 26px !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button yt-icon {\n  color: var(--frst-bg) !important;\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button svg,\nhtml.frst-on ytmusic-player-bar #play-pause-button path {\n  fill: var(--frst-bg) !important;\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button:hover {\n  transform: scale(1.05);\n}\nhtml.frst-on ytmusic-player-bar #play-pause-button:active {\n  transform: scale(0.94);\n}\n\nhtml.frst-on ytmusic-player-bar .time-info {\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text2) !important;\n  font-size: 12px !important;\n}\nhtml.frst-on ytmusic-player-bar .thumbnail-image-wrapper {\n  border-radius: 8px !important;\n  overflow: hidden;\n  box-shadow: 0 0 0 0.5px var(--frst-sep);\n}\nhtml.frst-on ytmusic-player-bar .thumbnail-image-wrapper img {\n  border-radius: 8px !important;\n}\nhtml.frst-on ytmusic-player-bar .title {\n  font-weight: 600 !important;\n}\nhtml.frst-on ytmusic-player-bar .byline {\n  color: var(--frst-text2) !important;\n}\n\n/* Frost's own buttons in the bar: lyrics, mini player, Listening Room. */\n.frst-dock-btn {\n  all: unset;\n  box-sizing: border-box;\n  width: 40px;\n  height: 40px;\n  display: inline-grid;\n  place-items: center;\n  border-radius: 999px;\n  color: var(--frst-text2, #bbb);\n  cursor: pointer;\n  transition: background 160ms ease, color 160ms ease;\n}\n.frst-dock-btn:hover {\n  background: color-mix(in srgb, var(--frst-text, #fff) 10%, transparent);\n  color: var(--frst-text, #fff);\n}\n.frst-dock-btn:focus-visible,\n.frst-chip:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 2px;\n}\n.frst-dock-btn svg {\n  width: 22px;\n  height: 22px;\n}\nhtml:not(.frst-on) .frst-dock-btn,\nhtml:not(.frst-lyrics-on) .frst-lyrics-btn {\n  display: none;\n}\n\n/* The line being sung, floating just above the dock. */\n#frst-caption {\n  all: unset;\n  box-sizing: border-box;\n  position: fixed;\n  left: 50%;\n  bottom: calc(var(--frst-bar-h, 72px) + 22px);\n  z-index: 10;\n  transform: translateX(-50%);\n  max-width: min(620px, calc(100vw - 48px));\n  padding: 8px 18px;\n  border-radius: 999px;\n  cursor: pointer;\n  font: 650 15px/1.3 var(--frst-display, -apple-system, sans-serif);\n  letter-spacing: -0.01em;\n  color: var(--frst-text);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 14px 34px -14px rgba(0, 0, 0, 0.6);\n}\n#frst-caption span {\n  display: block;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n#frst-caption:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n#frst-caption[hidden],\nhtml:not(.frst-on) #frst-caption,\nhtml.frst-page-open #frst-caption,\nhtml.frst-room-open #frst-caption {\n  display: none;\n}\n\n/* Up next, above the next button. */\n#frst-peek {\n  position: fixed;\n  z-index: 2147482000;\n  transform: translateX(-50%);\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  max-width: 280px;\n  padding: 8px 14px 8px 8px;\n  border-radius: 14px;\n  pointer-events: none;\n  font: 13px/1.3 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 18px 40px -16px rgba(0, 0, 0, 0.65);\n}\n#frst-peek[hidden],\nhtml:not(.frst-on) #frst-peek {\n  display: none;\n}\n#frst-peek img {\n  flex: none;\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  object-fit: cover;\n  background: var(--frst-raised);\n}\n.frst-peek-text {\n  display: grid;\n  min-width: 0;\n}\n.frst-peek-text > * {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.frst-peek-text small {\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--frst-accent);\n}\n.frst-peek-text span {\n  color: var(--frst-text2);\n}\n\n/* Shown in the bar while a sleep timer, a speed or a repeating section is on; click to cancel. */\n.frst-chip {\n  all: unset;\n  box-sizing: border-box;\n  height: 28px;\n  margin-right: 4px;\n  padding: 0 10px 0 8px;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  border-radius: 999px;\n  font: 600 12px/1 var(--frst-ui, Roboto, sans-serif);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n  color: var(--frst-accent, #9db4ff);\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 16%, transparent);\n  cursor: pointer;\n  transition: background 160ms ease;\n}\n.frst-chip[hidden] {\n  display: none;\n}\n.frst-chip:hover {\n  background: color-mix(in srgb, var(--frst-accent, #9db4ff) 26%, transparent);\n}\n.frst-chip svg {\n  width: 15px;\n  height: 15px;\n}\n\n/* ---------- Full-screen player page ---------- */\n\nhtml.frst-on ytmusic-player-page {\n  background: transparent !important;\n  /* Clear the floating dock (72px + 10px gap + 10px air). */\n  bottom: 92px !important;\n}\n\n/* The cover: rounded and softly lit by its own colour. No reflection. */\nhtml.frst-on ytmusic-player-page ytmusic-player#player {\n  border-radius: 18px !important;\n  overflow: hidden !important;\n  background: color-mix(in srgb, var(--frst-surface) 70%, transparent) !important;\n  box-shadow:\n    0 0 0 0.5px rgba(255, 255, 255, 0.08),\n    0 30px 80px -36px var(--frst-glow),\n    0 24px 50px -24px rgba(0, 0, 0, 0.7) !important;\n  transition: box-shadow 600ms ease;\n}\nhtml.frst-on ytmusic-player-page #song-image img {\n  border-radius: 18px;\n}\n\n/* YouTube Music's switches (Autoplay in Up next, Settings). Its off track is\n   black at 40%, which vanishes on dark themes and leaves a lone white knob. */\nhtml.frst-on tp-yt-paper-toggle-button {\n  --paper-toggle-button-unchecked-bar-color: color-mix(in srgb, var(--frst-text) 28%, transparent) !important;\n  --paper-toggle-button-unchecked-button-color: #fff !important;\n  --paper-toggle-button-unchecked-ink-color: var(--frst-text2) !important;\n  --paper-toggle-button-checked-bar-color: var(--frst-accent) !important;\n  --paper-toggle-button-checked-button-color: #fff !important;\n  --paper-toggle-button-checked-ink-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-toggle-button :is(#toggleBar, .toggle-bar) {\n  opacity: 1 !important;\n  background-color: color-mix(in srgb, var(--frst-text) 28%, transparent) !important;\n  box-shadow: inset 0 0 0 0.5px var(--frst-sep);\n}\nhtml.frst-on tp-yt-paper-toggle-button[checked] :is(#toggleBar, .toggle-bar) {\n  background-color: var(--frst-accent) !important;\n}\nhtml.frst-on tp-yt-paper-toggle-button :is(#toggleButton, .toggle-button) {\n  background-color: #fff !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45) !important;\n}\n\n/* Song / Video switch: a glass segmented control. */\nhtml.frst-on ytmusic-av-toggle .av-toggle {\n  background: color-mix(in srgb, var(--frst-text) 8%, transparent) !important;\n  box-shadow: var(--frst-edge);\n  border-radius: 10px !important;\n  padding: 2px !important;\n}\nhtml.frst-on ytmusic-av-toggle button {\n  border-radius: 8px !important;\n  font-weight: 600 !important;\n  background: transparent !important;\n  color: var(--frst-text2) !important;\n}\nhtml.frst-on ytmusic-av-toggle button[aria-pressed='true'] {\n  background: color-mix(in srgb, var(--frst-text) 16%, transparent) !important;\n  color: var(--frst-text) !important;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);\n}\n\n/* Right column: one glass card holding the tabs and their content. */\nhtml.frst-on ytmusic-player-page #side-panel {\n  background: var(--frst-mat) !important;\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  border-radius: 20px !important;\n  box-shadow: var(--frst-edge), 0 24px 60px -30px rgba(0, 0, 0, 0.7) !important;\n  overflow: hidden;\n  padding: 0 8px 8px !important;\n  box-sizing: border-box;\n  margin-bottom: 12px !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tabs {\n  margin: 10px 4px 6px;\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--frst-text) 7%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tabs #selectionBar {\n  display: none !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab {\n  height: calc(100% - 6px);\n  margin: 3px;\n  border-radius: 8px;\n  text-transform: none !important;\n  letter-spacing: 0 !important;\n  font-weight: 600 !important;\n  color: var(--frst-text2) !important;\n  transition: background 200ms ease, color 200ms ease;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab .tab-content {\n  text-transform: none !important;\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab.iron-selected {\n  color: var(--frst-text) !important;\n  background: color-mix(in srgb, var(--frst-text) 14%, transparent);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);\n}\nhtml.frst-on ytmusic-player-page tp-yt-paper-tab[disabled] {\n  opacity: 0.4;\n}\n\n/* Queue rows, with \"Playing from\" above them on the same left and right edges. */\nhtml.frst-on ytmusic-player-page ytmusic-queue-header-renderer {\n  padding-inline: 8px !important;\n  box-sizing: border-box;\n}\nhtml.frst-on ytmusic-player-queue-item {\n  border-radius: 10px;\n  transition: background 160ms ease;\n}\nhtml.frst-on ytmusic-player-queue-item:hover {\n  background: color-mix(in srgb, var(--frst-text) 7%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-queue-item[selected] {\n  background: color-mix(in srgb, var(--frst-accent) 16%, transparent) !important;\n}\nhtml.frst-on ytmusic-player-queue-item .song-title {\n  font-weight: 600 !important;\n}\nhtml.frst-on ytmusic-player-queue-item .duration {\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text3) !important;\n}\n\n/* Lyrics: readable lines with room to breathe, fading out at the panel edges. */\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer {\n  padding: 8px 20px 40px !important;\n  box-sizing: border-box;\n}\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer .description {\n  font-size: 19px !important;\n  line-height: 1.75 !important;\n  font-weight: 600 !important;\n  color: var(--frst-text) !important;\n  letter-spacing: -0.005em;\n  white-space: pre-wrap;\n}\nhtml.frst-on ytmusic-player-page ytmusic-description-shelf-renderer .footer {\n  color: var(--frst-text3) !important;\n  font-size: 12px !important;\n}\nhtml.frst-on ytmusic-player-page #tab-renderer {\n  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 14px, #000 calc(100% - 28px), transparent);\n  mask-image: linear-gradient(to bottom, transparent, #000 14px, #000 calc(100% - 28px), transparent);\n}\n\n/* Frost's synced lyrics standing in for YouTube Music's own in the Lyrics tab. */\nhtml.frst-on .frst-lyrics-host {\n  position: relative !important;\n  overflow: hidden !important;\n  min-height: 320px;\n}\nhtml.frst-on .frst-lyrics-host > :not(.frst-lyrics) {\n  display: none !important;\n}\nhtml.frst-on .frst-lyrics-host > .frst-lyrics {\n  position: absolute;\n  inset: 0;\n  --frst-ly-base: 30px;\n  padding-inline: 20px;\n}\n\n/* ---------- Synced lyrics (Lyrics tab and Listening Room) ---------- */\n\n.frst-lyrics {\n  --frst-ly-base: clamp(24px, 2.6vw, 40px);\n  --frst-ly-size: calc(var(--frst-ly-base) * var(--frst-ly-scale, 1));\n  position: relative;\n  box-sizing: border-box;\n  height: 100%;\n  color: var(--frst-text, #fff);\n  font-family: var(--frst-display, -apple-system, sans-serif);\n}\nhtml.frst-ly-size-small {\n  --frst-ly-scale: 0.78;\n}\nhtml.frst-ly-size-large {\n  --frst-ly-scale: 1.25;\n}\n.frst-ly-scroll {\n  /* Line offsets are measured from here when scrolling the sung line into place. */\n  position: relative;\n  height: 100%;\n  /* Room for the lit background to stick out past the words on both sides. */\n  margin-inline: calc(var(--frst-ly-size) * -0.35);\n  padding-inline: calc(var(--frst-ly-size) * 0.35);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  scrollbar-width: none;\n  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 80%, transparent);\n  mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 80%, transparent);\n}\n.frst-ly-scroll::-webkit-scrollbar {\n  display: none;\n}\n.frst-ly-pad {\n  height: 36%;\n}\n.frst-ly-line {\n  all: unset;\n  box-sizing: border-box;\n  display: block;\n  width: calc(100% + 0.7em);\n  margin: 0 -0.35em 0.3em;\n  padding: 0.12em 0.35em;\n  border-radius: 0.3em;\n  font-size: var(--frst-ly-size);\n  font-weight: 700;\n  line-height: 1.22;\n  letter-spacing: -0.015em;\n  overflow-wrap: anywhere;\n  color: inherit;\n  opacity: 0.34;\n  filter: blur(calc(var(--frst-ly-d, 0) * 0.55px));\n  transform: scale(0.96);\n  transform-origin: left center;\n  cursor: pointer;\n  transition: opacity 450ms ease, filter 450ms ease, transform 550ms var(--frst-ease, ease), background 160ms ease;\n}\n.frst-ly-line > span {\n  display: block;\n}\n/* Latin letters and the translation, under the line they belong to. */\n.frst-ly-sub {\n  margin-top: 0.12em;\n  font-size: 0.52em;\n  font-weight: 600;\n  line-height: 1.3;\n  letter-spacing: 0;\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n}\n.frst-ly-line.is-active .is-roman {\n  color: var(--frst-text, #fff);\n}\nhtml.frst-type-editorial .frst-ly-line {\n  font-weight: 560;\n  letter-spacing: -0.01em;\n}\n.frst-ly-line.is-past {\n  opacity: 0.24;\n}\n.frst-ly-line.is-active {\n  opacity: 1;\n  filter: none;\n  transform: none;\n  text-shadow: 0 0 28px color-mix(in srgb, var(--frst-glow, transparent) 60%, transparent);\n}\n.frst-ly-line:hover {\n  opacity: 0.8;\n  filter: none;\n  background: color-mix(in srgb, var(--frst-text, #fff) 7%, transparent);\n}\n.frst-ly-line:focus-visible {\n  outline: 2px solid var(--frst-accent, #9db4ff);\n  outline-offset: 0;\n}\n.frst-lyrics.is-browsing .frst-ly-line {\n  filter: none;\n}\n.frst-ly-line.is-plain {\n  cursor: text;\n  user-select: text;\n  opacity: 0.92;\n  filter: none;\n  transform: none;\n  font-size: calc(var(--frst-ly-size) * 0.82);\n  font-weight: 600;\n  margin-bottom: 0.15em;\n}\n.frst-ly-line.is-plain:hover {\n  background: none;\n}\n.frst-ly-line.is-plain.is-gap {\n  height: 0.8em;\n}\n.frst-ly-line > .frst-ly-dots {\n  display: inline-flex;\n  gap: 0.22em;\n  padding: 0.3em 0;\n}\n.frst-ly-dots i {\n  width: 0.28em;\n  height: 0.28em;\n  border-radius: 50%;\n  background: currentColor;\n  opacity: 0.35;\n}\n.frst-ly-credit {\n  margin: 2em 0 0;\n  font: 500 12px/1.4 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n}\n.frst-ly-note {\n  height: 100%;\n  display: grid;\n  place-content: center;\n  justify-items: center;\n  gap: 14px;\n  text-align: center;\n  font: 600 16px/1.4 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text2, rgba(255, 255, 255, 0.6));\n}\n.frst-ly-note p {\n  margin: 0;\n}\n.frst-ly-retry {\n  all: unset;\n  padding: 7px 16px;\n  border-radius: 999px;\n  cursor: pointer;\n  font-size: 13px;\n  color: var(--frst-text, #fff);\n  background: color-mix(in srgb, var(--frst-text, #fff) 12%, transparent);\n}\n.frst-ly-retry:hover {\n  background: color-mix(in srgb, var(--frst-text, #fff) 18%, transparent);\n}\n.frst-ly-skeleton {\n  height: calc(var(--frst-ly-size) * 0.8);\n  margin: 0 0 calc(var(--frst-ly-size) * 0.55);\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--frst-text, #fff) 9%, transparent);\n}\n.frst-lyrics[data-kind='loading'] .frst-ly-scroll {\n  padding-top: 18%;\n}\n/* Reading and timing options: out of the way until you reach for them. */\n.frst-ly-tools {\n  position: absolute;\n  right: 12px;\n  bottom: 12px;\n  display: flex;\n  gap: 6px;\n  opacity: 0;\n  transition: opacity 200ms ease;\n}\n.frst-lyrics:hover .frst-ly-tools,\n.frst-ly-tools:focus-within {\n  opacity: 1;\n}\n.frst-ly-tool,\n#frst-room .frst-ly-tool {\n  all: unset;\n  box-sizing: border-box;\n  min-width: 32px;\n  height: 32px;\n  padding: 0 9px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  border-radius: 999px;\n  cursor: pointer;\n  font: 650 13px/1 var(--frst-ui, -apple-system, sans-serif);\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text, #fff);\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 8px 20px -10px rgba(0, 0, 0, 0.5);\n}\n.frst-ly-tool svg {\n  width: 17px;\n  height: 17px;\n}\n.frst-ly-tool:hover {\n  background: var(--frst-raised);\n}\n.frst-ly-tool[aria-pressed='true'],\n#frst-room .frst-ly-tool[aria-pressed='true'] {\n  color: var(--frst-on-accent);\n  background: var(--frst-accent);\n}\n.frst-ly-tool:disabled {\n  cursor: default;\n  color: var(--frst-text2);\n}\n.frst-ly-tool:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n.frst-ly-nudge {\n  display: inline-flex;\n  border-radius: 999px;\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 8px 20px -10px rgba(0, 0, 0, 0.5);\n}\n.frst-ly-nudge .frst-ly-tool,\n#frst-room .frst-ly-nudge .frst-ly-tool {\n  background: none;\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n  box-shadow: none;\n}\n.frst-ly-nudge .frst-ly-tool:not(:disabled):hover {\n  background: color-mix(in srgb, var(--frst-text) 12%, transparent);\n}\n.frst-ly-tool.is-value {\n  min-width: 62px;\n}\n\n/* ---------- Optional tidy-ups ---------- */\n\nhtml.frst-hide-upsell ytmusic-guide-entry-renderer:has(a[href*='music_premium']),\nhtml.frst-hide-upsell ytmusic-guide-entry-renderer:has(a[href*='SPunlimited']),\nhtml.frst-hide-upsell ytmusic-pivot-bar-item-renderer[tab-id='SPunlimited'],\nhtml.frst-hide-upsell ytmusic-mealbar-promo-renderer {\n  display: none !important;\n}\n\n/* ---------- Motion ---------- */\n\n@media (prefers-reduced-motion: no-preference) {\n  html.frst-motion ytmusic-browse-response #contents > ytmusic-section-list-renderer {\n    animation: frst-fade 360ms ease both;\n  }\n  html.frst-motion ytmusic-player-page #side-panel {\n    animation: frst-fade 420ms ease both;\n  }\n  html.frst-motion.frst-covers-flat ytmusic-two-row-item-renderer .image-wrapper {\n    transition: transform 260ms var(--frst-ease), box-shadow 260ms ease;\n  }\n  html.frst-motion.frst-covers-flat ytmusic-two-row-item-renderer:hover .image-wrapper {\n    transform: translateY(-3px);\n    box-shadow: 0 16px 32px -16px var(--frst-glow);\n  }\n}\n@keyframes frst-fade {\n  from {\n    opacity: 0;\n  }\n  to {\n    opacity: 1;\n  }\n}\n\n/* ---------- Listening Room ---------- */\n\n#frst-room {\n  --frst-cover: min(calc(100vh - 380px), 38vw, 560px);\n  position: fixed;\n  inset: 0;\n  z-index: 2147483000;\n  color: var(--frst-text, #fff);\n  font-family: var(--frst-ui, -apple-system, sans-serif);\n  background: var(--frst-bg, #111);\n  overflow: hidden;\n  opacity: 0;\n  /* While it fades out, clicks already belong to the page behind it. */\n  pointer-events: none;\n  transition: opacity 380ms var(--frst-ease, ease);\n  -webkit-font-smoothing: antialiased;\n}\n#frst-room[hidden] {\n  display: none;\n}\n#frst-room.is-open {\n  opacity: 1;\n  pointer-events: auto;\n}\n/* No weight of its own, so each button's own look wins over it. */\n:where(#frst-room) button {\n  font: inherit;\n  color: inherit;\n}\n#frst-room :focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 3px;\n}\n#frst-room:focus,\n#frst-room:focus-visible {\n  outline: none;\n}\n.frst-room-bg {\n  position: absolute;\n  inset: 0;\n  overflow: hidden;\n}\n.frst-room-bg .frst-bd-layer.is-shown {\n  opacity: 0.85;\n}\n.frst-room-shade {\n  position: absolute;\n  inset: 0;\n  background:\n    radial-gradient(70% 60% at 50% 38%, transparent, color-mix(in srgb, var(--frst-bg) 70%, transparent)),\n    linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 20%, transparent), color-mix(in srgb, var(--frst-bg) 75%, transparent));\n}\n.frst-room-top {\n  position: absolute;\n  top: 20px;\n  left: 24px;\n  right: 24px;\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  z-index: 3;\n}\n.frst-room-close {\n  all: unset;\n  box-sizing: border-box;\n  width: 36px;\n  height: 36px;\n  display: grid;\n  place-items: center;\n  border-radius: 999px;\n  cursor: pointer;\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge);\n}\n.frst-room-close svg {\n  width: 18px;\n  height: 18px;\n}\n.frst-room-label {\n  font-weight: 600;\n  font-size: 13px;\n  letter-spacing: 0.01em;\n}\n.frst-room-keys {\n  margin-left: auto;\n  font-size: 12px;\n  color: var(--frst-text2);\n}\n.frst-stage {\n  position: absolute;\n  top: 70px;\n  left: 0;\n  right: 0;\n  bottom: 250px;\n  display: grid;\n  place-items: center;\n  perspective: 1600px;\n  z-index: 2;\n}\n.frst-stage > * {\n  grid-area: 1 / 1;\n}\n.frst-flow {\n  position: relative;\n  width: var(--frst-cover);\n  height: var(--frst-cover);\n  transform-style: preserve-3d;\n  transform: scale(0.94);\n  transition: transform 700ms var(--frst-ease);\n}\n#frst-room.is-open .frst-flow {\n  transform: none;\n}\n#frst-room[data-covers='vinyl'] .frst-flow {\n  margin-right: calc(var(--frst-cover) * 0.32);\n}\n.frst-cover {\n  all: unset;\n  position: absolute;\n  inset: 0;\n  cursor: pointer;\n  transform-style: preserve-3d;\n  transition: transform 700ms var(--frst-ease), filter 700ms ease, opacity 500ms ease;\n  filter: brightness(calc(1 - var(--frst-dim, 0)));\n}\n/* On its way in or out at the end of the row. */\n.frst-cover.is-away {\n  opacity: 0;\n}\n.frst-cover:not(.is-current):hover {\n  filter: brightness(1);\n}\n.frst-sleeve {\n  position: relative;\n  display: block;\n  width: 100%;\n  height: 100%;\n  border-radius: 18px;\n  overflow: hidden;\n  background: var(--frst-raised);\n  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 30px 60px -24px rgba(0, 0, 0, 0.8);\n  -webkit-box-reflect: below 14px linear-gradient(transparent 76%, rgba(255, 255, 255, 0.2));\n  transition: transform 220ms ease-out, box-shadow 600ms ease;\n  z-index: 1;\n}\n.frst-cover.is-current .frst-sleeve {\n  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 50px 110px -30px var(--frst-glow), 0 40px 70px -30px rgba(0, 0, 0, 0.85);\n}\n.frst-sleeve::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  background: radial-gradient(circle at var(--frst-gx, 30%) var(--frst-gy, 0%), rgba(255, 255, 255, 0.24), transparent 55%);\n  mix-blend-mode: soft-light;\n}\n.frst-sleeve img {\n  display: block;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.frst-disc {\n  position: absolute;\n  inset: 3%;\n  border-radius: 50%;\n  z-index: 0;\n  transform: translateX(0);\n  transition: transform 1100ms var(--frst-ease) 200ms;\n}\n#frst-room.is-open .frst-disc {\n  transform: translateX(34%);\n}\n.frst-disc-spin {\n  position: absolute;\n  inset: 0;\n  border-radius: 50%;\n  background:\n    radial-gradient(circle, transparent 0 18%, rgba(0, 0, 0, 0) 18.5%),\n    repeating-radial-gradient(circle, #121214 0 1.2px, #1d1d21 1.6px 2.6px),\n    #111;\n  box-shadow: 0 20px 50px -20px rgba(0, 0, 0, 0.9), inset 0 0 0 1px rgba(255, 255, 255, 0.05);\n}\n.frst-disc-spin::before {\n  /* Label: the cover art, so the turning shows. */\n  content: '';\n  position: absolute;\n  inset: 32%;\n  border-radius: 50%;\n  background: var(--frst-label, var(--frst-accent)) center / cover;\n  box-shadow: 0 0 0 3px #0c0c0e;\n}\n.frst-disc-spin::after {\n  /* Spindle hole and a fixed sheen. */\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: 50%;\n  background:\n    radial-gradient(circle, #0c0c0e 0 1.6%, transparent 1.8%),\n    conic-gradient(from 30deg, transparent 0 8%, rgba(255, 255, 255, 0.08) 12%, transparent 18% 58%, rgba(255, 255, 255, 0.06) 62%, transparent 68%);\n}\n.frst-room-dock {\n  position: absolute;\n  left: 50%;\n  bottom: 28px;\n  transform: translate(-50%, 16px);\n  width: min(720px, calc(100vw - 48px));\n  box-sizing: border-box;\n  padding: 20px 26px 16px;\n  border-radius: 28px;\n  background: var(--frst-mat);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 30px 80px -30px rgba(0, 0, 0, 0.8);\n  display: grid;\n  gap: 14px;\n  z-index: 3;\n  opacity: 0;\n  transition: transform 700ms var(--frst-ease) 80ms, opacity 500ms ease 80ms;\n}\n#frst-room.is-open .frst-room-dock {\n  transform: translate(-50%, 0);\n  opacity: 1;\n}\n.frst-room-meta {\n  min-width: 0;\n  text-align: center;\n}\n.frst-room-title {\n  margin: 0;\n  font-family: var(--frst-display);\n  font-size: clamp(22px, 2.3vw, 34px);\n  font-weight: 650;\n  letter-spacing: -0.02em;\n  line-height: 1.15;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\nhtml.frst-type-editorial .frst-room-title {\n  font-style: italic;\n  font-weight: 500;\n}\n.frst-room-sub {\n  margin: 4px 0 0;\n  font-size: 14px;\n  color: var(--frst-text2);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.frst-track {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.frst-time {\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text2);\n  min-width: 38px;\n}\n.frst-time:last-child {\n  text-align: right;\n}\n.frst-track-bar {\n  --fill: 0%;\n  -webkit-appearance: none;\n  appearance: none;\n  flex: 1;\n  min-width: 0;\n  height: 18px;\n  margin: 0;\n  background: transparent;\n  cursor: pointer;\n}\n.frst-track-bar:disabled {\n  cursor: default;\n}\n.frst-track-bar::-webkit-slider-runnable-track {\n  height: 4px;\n  border-radius: 4px;\n  background: linear-gradient(to right, var(--frst-accent) var(--fill), color-mix(in srgb, var(--frst-text) 16%, transparent) var(--fill));\n  transition: height 160ms var(--frst-ease);\n}\n.frst-track-bar:hover::-webkit-slider-runnable-track,\n.frst-track-bar:focus-visible::-webkit-slider-runnable-track {\n  height: 6px;\n}\n/* The repeating section stands out from the rest of the line. */\n.frst-track-bar.has-loop::-webkit-slider-runnable-track {\n  background:\n    linear-gradient(to right, transparent var(--from), color-mix(in srgb, var(--frst-text) 60%, transparent) var(--from) calc(var(--to) + 2px), transparent calc(var(--to) + 2px)),\n    linear-gradient(to right, var(--frst-accent) var(--fill), color-mix(in srgb, var(--frst-text) 16%, transparent) var(--fill));\n}\n.frst-track-bar::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  width: 14px;\n  height: 14px;\n  margin-top: -5px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.5);\n  transform: scale(0);\n  transition: transform 160ms var(--frst-ease);\n}\n.frst-track-bar:hover::-webkit-slider-thumb,\n.frst-track-bar:active::-webkit-slider-thumb,\n.frst-track-bar:focus-visible::-webkit-slider-thumb {\n  margin-top: -4px;\n  transform: none;\n}\n.frst-ctls {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 14px;\n}\n/* Like, repeat a section, speed and full screen: quieter than the transport between them. */\n.frst-ctl-small {\n  color: var(--frst-text2) !important;\n}\n.frst-ctl-small:hover {\n  color: var(--frst-text) !important;\n}\n.frst-ctl.frst-ctl-small svg {\n  width: 20px;\n  height: 20px;\n}\n.frst-ctl-small[aria-pressed='true'],\n.frst-ctl-speed.is-set {\n  color: var(--frst-accent) !important;\n}\n.frst-ctl-small:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n#frst-room .frst-ctl-speed {\n  font: 650 13px/1 var(--frst-ui);\n  letter-spacing: -0.02em;\n}\n.frst-ctl {\n  all: unset;\n  box-sizing: border-box;\n  width: 44px;\n  height: 44px;\n  display: grid;\n  place-items: center;\n  border-radius: 999px;\n  cursor: pointer;\n  transition: background 160ms ease, transform 160ms var(--frst-ease);\n}\n.frst-ctl:hover {\n  background: color-mix(in srgb, var(--frst-text) 10%, transparent);\n}\n.frst-ctl:active {\n  transform: scale(0.94);\n}\n.frst-ctl svg {\n  width: 24px;\n  height: 24px;\n}\n.frst-ctl-play {\n  width: 58px;\n  height: 58px;\n  background: var(--frst-text);\n  color: var(--frst-bg) !important;\n  box-shadow: 0 10px 24px -8px rgba(0, 0, 0, 0.6);\n}\n.frst-ctl-play:hover {\n  background: var(--frst-text);\n  transform: scale(1.05);\n}\n.frst-ctl-play svg {\n  width: 28px;\n  height: 28px;\n}\n\n/* Visualizer: bars rising from the floor, behind the cover. */\n.frst-viz {\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: 200px;\n  width: 100%;\n  height: 34vh;\n  z-index: 1;\n  opacity: 0.55;\n  pointer-events: none;\n  -webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);\n  mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);\n}\n.frst-viz[hidden] {\n  display: none;\n}\n\n/* Lyrics mode: the cover on the left, the words on the right. */\n.frst-room-pill {\n  all: unset;\n  box-sizing: border-box;\n  height: 32px;\n  padding: 0 14px 0 11px;\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  border-radius: 999px;\n  cursor: pointer;\n  font-size: 13px;\n  font-weight: 600;\n  background: var(--frst-mat-raised);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge);\n  transition: background 160ms ease, color 160ms ease;\n}\n.frst-room-pill[hidden] {\n  display: none;\n}\n.frst-room-pill svg {\n  width: 17px;\n  height: 17px;\n}\n.frst-room-pill[aria-pressed='true'] {\n  background: var(--frst-text);\n  color: var(--frst-bg);\n}\n#frst-room .frst-stage > .frst-lyrics {\n  display: none;\n}\n#frst-room.is-lyrics {\n  --frst-cover: min(calc(100vh - 400px), 30vw, 480px);\n}\n#frst-room.is-lyrics .frst-stage {\n  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);\n  column-gap: clamp(24px, 4vw, 72px);\n  grid-template-rows: minmax(0, 1fr);\n  padding: 0 clamp(24px, 6vw, 110px);\n  place-items: center stretch;\n}\n#frst-room.is-lyrics .frst-stage > .frst-flow {\n  grid-area: 1 / 1;\n  justify-self: end;\n  margin-right: 0;\n}\n#frst-room.is-lyrics .frst-stage > .frst-lyrics {\n  --frst-ly-base: clamp(30px, 3.4vw, 54px);\n  display: block;\n  grid-area: 1 / 2;\n  align-self: stretch;\n  max-width: 760px;\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .frst-lyrics[data-kind='loading'] .frst-ly-skeleton {\n    animation: frst-pulse 1.4s ease-in-out infinite alternate;\n  }\n  /* One dot after another fills over the length of the break. */\n  .frst-ly-line.is-active .frst-ly-dots i {\n    animation: frst-dot calc(var(--frst-gap, 6s) / 3) linear calc(var(--frst-gap-at, 0s) + var(--frst-gap, 6s) / 3 * var(--i, 0)) both;\n  }\n  html:not(.frst-playing) .frst-ly-dots i {\n    animation-play-state: paused;\n  }\n  .frst-ly-dots i:nth-child(2) {\n    --i: 1;\n  }\n  .frst-ly-dots i:nth-child(3) {\n    --i: 2;\n  }\n  #frst-room.is-playing .frst-disc-spin {\n    animation: frst-spin 1.8s linear infinite;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  #frst-room,\n  #frst-room * {\n    transition: none !important;\n  }\n}\n@media (prefers-reduced-motion: no-preference) {\n  #frst-caption span,\n  .frst-room-meta span {\n    animation: frst-rise 320ms var(--frst-ease, ease) both;\n  }\n  #frst-peek:not([hidden]) {\n    animation: frst-fade 160ms ease both;\n  }\n}\n@keyframes frst-rise {\n  from {\n    opacity: 0;\n    transform: translateY(6px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n@keyframes frst-pulse {\n  from {\n    opacity: 0.35;\n  }\n  to {\n    opacity: 1;\n  }\n}\n@keyframes frst-dot {\n  from {\n    opacity: 0.35;\n    transform: none;\n  }\n  80% {\n    transform: scale(1.25);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n@keyframes frst-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n@keyframes frst-drift {\n  from {\n    transform: scale(1) translate(0, 0);\n  }\n  to {\n    transform: scale(1.12) translate(-3%, 2%);\n  }\n}\n@media (max-width: 760px) {\n  .frst-room-keys {\n    display: none;\n  }\n  .frst-room-pill {\n    margin-left: auto;\n  }\n  /* Too narrow for side by side: the words take the stage. */\n  #frst-room.is-lyrics .frst-stage {\n    grid-template-columns: minmax(0, 1fr);\n  }\n  #frst-room.is-lyrics .frst-stage > .frst-flow {\n    display: none;\n  }\n  #frst-room.is-lyrics .frst-stage > .frst-lyrics {\n    grid-area: 1 / 1;\n  }\n}\n\n/* ---------- Listening Room: up next, and the quiet after you stop moving ---------- */\n\n.frst-room-meta span {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.frst-room-queue {\n  position: absolute;\n  top: 74px;\n  right: 24px;\n  bottom: 28px;\n  width: min(340px, calc(100vw - 48px));\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  border-radius: 24px;\n  overflow: hidden;\n  background: var(--frst-mat);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 30px 80px -30px rgba(0, 0, 0, 0.8);\n  z-index: 4;\n  opacity: 0;\n  visibility: hidden;\n  transform: translateX(24px);\n  transition: opacity 260ms ease, transform 420ms var(--frst-ease), visibility 0s 420ms;\n}\n#frst-room.is-queue .frst-room-queue {\n  opacity: 1;\n  visibility: visible;\n  transform: none;\n  transition: opacity 260ms ease, transform 420ms var(--frst-ease);\n}\n.frst-room-queue header {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 18px 20px 10px;\n  font-size: 12px;\n  color: var(--frst-text2);\n}\n.frst-room-queue h3 {\n  margin: 0;\n  font: 700 17px/1.2 var(--frst-display);\n  letter-spacing: -0.01em;\n  color: var(--frst-text);\n}\n.frst-room-rows {\n  overflow-y: auto;\n  padding: 0 8px 12px;\n  scrollbar-width: thin;\n  scrollbar-color: color-mix(in srgb, var(--frst-text) 22%, transparent) transparent;\n}\n#frst-room .frst-room-rows button {\n  all: unset;\n  box-sizing: border-box;\n  width: 100%;\n  display: grid;\n  grid-template-columns: 44px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  padding: 7px 12px 7px 8px;\n  border-radius: 12px;\n  cursor: pointer;\n  font: 14px/1.3 var(--frst-ui);\n}\n#frst-room .frst-room-rows button:hover {\n  background: color-mix(in srgb, var(--frst-text) 9%, transparent);\n}\n#frst-room .frst-room-rows button:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: -2px;\n}\n.frst-room-rows img {\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  object-fit: cover;\n  background: var(--frst-raised);\n}\n.frst-room-rows .frst-time {\n  min-width: 0;\n}\n/* Wide enough for both: the row of covers moves over instead of sitting under the list. */\n@media (min-width: 1100px) {\n  .frst-stage,\n  .frst-room-dock {\n    transition: right 520ms var(--frst-ease), left 520ms var(--frst-ease), transform 700ms var(--frst-ease) 80ms, opacity 500ms ease 80ms;\n  }\n  #frst-room.is-queue .frst-stage {\n    right: 372px;\n  }\n  #frst-room.is-queue .frst-room-dock {\n    left: calc(50% - 186px);\n  }\n}\n\n#frst-room.is-idle {\n  cursor: none;\n}\n.frst-room-top,\n.frst-ctls,\n.frst-track {\n  transition: opacity 600ms ease;\n}\n#frst-room.is-idle .frst-room-top,\n#frst-room.is-idle .frst-ctls,\n#frst-room.is-idle .frst-ly-tools {\n  opacity: 0;\n}\n#frst-room.is-idle .frst-track {\n  opacity: 0.55;\n}\n#frst-room.is-idle .frst-room-dock {\n  background: transparent;\n  box-shadow: none;\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n  transform: translate(-50%, 44px);\n}\n#frst-room.is-idle:not(.is-lyrics) .frst-flow {\n  transform: translateY(14px) scale(1.05);\n}\n\n/* ---------- A repeating section, drawn on the dock's progress line ---------- */\n\n.frst-loop-marks {\n  position: absolute;\n  /* The same line YouTube Music's slider draws, once Frost has moved it. */\n  left: 18px;\n  right: 18px;\n  top: 6px;\n  height: 3px;\n  pointer-events: none;\n}\n.frst-loop-marks[hidden],\nhtml:not(.frst-on) .frst-loop-marks {\n  display: none;\n}\n.frst-loop-marks i {\n  position: absolute;\n  top: -3px;\n  height: 9px;\n  left: calc(var(--from) * 100%);\n  width: calc((var(--to) - var(--from)) * 100%);\n  min-width: 2px;\n  box-sizing: border-box;\n  border-radius: 3px;\n  border-inline: 2px solid var(--frst-text);\n  background: color-mix(in srgb, var(--frst-text) 28%, transparent);\n}\n.frst-loop-marks.is-open i {\n  border-right: 0;\n  border-radius: 1px;\n}\n\n/* ---------- HUD: what a key press just did ---------- */\n\n#frst-hud {\n  position: fixed;\n  top: 84px;\n  left: 50%;\n  z-index: 2147483600;\n  transform: translateX(-50%);\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  max-width: calc(100vw - 48px);\n  min-height: 44px;\n  box-sizing: border-box;\n  padding: 8px 18px 8px 14px;\n  border-radius: 999px;\n  font: 600 14px/1.3 var(--frst-ui, -apple-system, sans-serif);\n  font-variant-numeric: tabular-nums;\n  color: var(--frst-text, #fff);\n  background: var(--frst-mat-raised, #2a2d38);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 20px 50px -18px rgba(0, 0, 0, 0.7);\n}\n#frst-hud[hidden] {\n  display: none;\n}\n#frst-hud svg {\n  flex: none;\n  width: 20px;\n  height: 20px;\n  color: var(--frst-accent, #9db4ff);\n}\n.frst-hud-meter {\n  width: 96px;\n  height: 5px;\n  border-radius: 5px;\n  overflow: hidden;\n  background: color-mix(in srgb, var(--frst-text) 18%, transparent);\n}\n.frst-hud-meter i {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: var(--frst-text);\n  transform-origin: left;\n  transform: scaleX(var(--level, 0));\n}\n#frst-hud button {\n  all: unset;\n  flex: none;\n  padding: 6px 14px;\n  margin-right: -8px;\n  border-radius: 999px;\n  cursor: pointer;\n  font-size: 13px;\n  color: var(--frst-on-accent, #0b0d14);\n  background: var(--frst-accent, #9db4ff);\n}\n#frst-hud button:focus-visible {\n  outline: 2px solid var(--frst-text, #fff);\n  outline-offset: 2px;\n}\n\n/* ---------- Command bar ---------- */\n\n#frst-cmd {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483500;\n  display: grid;\n  justify-items: center;\n  align-items: start;\n  padding: min(18vh, 180px) 20px 20px;\n  background: color-mix(in srgb, var(--frst-bg) 30%, transparent);\n}\n#frst-cmd[hidden] {\n  display: none;\n}\n.frst-cmd-sheet {\n  width: min(620px, 100%);\n  max-height: 100%;\n  display: flex;\n  flex-direction: column;\n  border-radius: 22px;\n  overflow: hidden;\n  font: 15px/1.35 var(--frst-ui, -apple-system, sans-serif);\n  color: var(--frst-text);\n  background: color-mix(in srgb, var(--frst-raised) 86%, transparent);\n  -webkit-backdrop-filter: var(--frst-filter);\n  backdrop-filter: var(--frst-filter);\n  box-shadow: var(--frst-edge), 0 40px 100px -24px rgba(0, 0, 0, 0.75), 0 8px 24px -8px rgba(0, 0, 0, 0.4);\n}\n.frst-cmd-input {\n  all: unset;\n  box-sizing: border-box;\n  width: 100%;\n  padding: 20px 24px;\n  font: 400 21px/1.2 var(--frst-display, -apple-system, sans-serif);\n  letter-spacing: -0.01em;\n  color: var(--frst-text);\n  caret-color: var(--frst-accent);\n}\n.frst-cmd-input::placeholder {\n  color: var(--frst-text3);\n}\n.frst-cmd-list {\n  overflow-y: auto;\n  padding: 6px 8px 8px;\n  border-top: 0.5px solid var(--frst-sep);\n  scrollbar-width: none;\n}\n.frst-cmd-section {\n  padding: 10px 14px 5px;\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--frst-text2);\n}\n.frst-cmd-row {\n  display: grid;\n  grid-template-columns: 32px auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  min-height: 46px;\n  box-sizing: border-box;\n  padding: 6px 12px 6px 8px;\n  border-radius: 12px;\n  cursor: pointer;\n}\n.frst-cmd-row[aria-selected='true'] {\n  background: color-mix(in srgb, var(--frst-accent) 24%, transparent);\n}\n.frst-cmd-face {\n  width: 32px;\n  height: 32px;\n  display: grid;\n  place-items: center;\n  border-radius: 8px;\n  overflow: hidden;\n  color: var(--frst-text2);\n  background: color-mix(in srgb, var(--frst-text) 8%, transparent);\n}\n.frst-cmd-row[aria-selected='true'] .frst-cmd-face {\n  color: var(--frst-text);\n}\n.frst-cmd-face svg {\n  width: 18px;\n  height: 18px;\n}\n.frst-cmd-face img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.frst-cmd-title,\n.frst-cmd-detail {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.frst-cmd-title {\n  max-width: 360px;\n  font-weight: 550;\n}\n.frst-cmd-detail {\n  font-size: 13px;\n  color: var(--frst-text2);\n}\n.frst-cmd-row kbd {\n  grid-column: 4;\n  font: 500 12px/1 var(--frst-ui);\n  padding: 4px 7px;\n  border-radius: 6px;\n  color: var(--frst-text2);\n  background: color-mix(in srgb, var(--frst-text) 9%, transparent);\n}\n@media (prefers-reduced-motion: no-preference) {\n  #frst-hud:not([hidden]) {\n    animation: frst-drop 240ms var(--frst-ease, ease) both;\n  }\n  /* The colour fades rather than the whole layer: glass inside a fading layer can't see the page to blur it. */\n  #frst-cmd:not([hidden]) {\n    animation: frst-scrim 140ms ease;\n  }\n  #frst-cmd:not([hidden]) .frst-cmd-sheet {\n    animation: frst-sheet 260ms var(--frst-ease, ease) both;\n  }\n}\n@keyframes frst-scrim {\n  from {\n    background-color: transparent;\n  }\n}\n@keyframes frst-drop {\n  from {\n    opacity: 0;\n    transform: translate(-50%, -10px);\n  }\n  to {\n    opacity: 1;\n    transform: translate(-50%, 0);\n  }\n}\n@keyframes frst-sheet {\n  from {\n    opacity: 0;\n    transform: translateY(-8px) scale(0.98);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n/* ---------- What the system asks for ---------- */\n\n/* macOS \"Reduce transparency\": solid surfaces, whatever the Glass setting. */\n@media (prefers-reduced-transparency: reduce) {\n  html.frst-on.frst-on {\n    --frst-mat: var(--frst-surface);\n    --frst-mat-side: var(--frst-bg);\n    --frst-mat-raised: var(--frst-raised);\n    --frst-dock: var(--frst-surface);\n    --frst-bar-fill: var(--frst-bg);\n    --frst-filter: none;\n  }\n  html.frst-on ytmusic-player-bar {\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n  .frst-cmd-sheet {\n    background: var(--frst-raised);\n  }\n}\n/* macOS \"Increase contrast\": quiet text speaks up, and edges are drawn. */\n@media (prefers-contrast: more) {\n  html.frst-on {\n    --frst-text2: var(--frst-text) !important;\n    --frst-text3: var(--frst-text) !important;\n    --frst-sep: color-mix(in srgb, var(--frst-text) 45%, transparent) !important;\n  }\n  .frst-ly-line {\n    opacity: 0.75;\n    filter: none;\n  }\n}\n"; document.head.append(st);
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
exports.nudged = exports.songKey = exports.NUDGE_STEP = exports.NUDGES_KEY = exports.DURATION_TOLERANCE = void 0;
exports.parseLrc = parseLrc;
exports.lineAt = lineAt;
exports.withIntro = withIntro;
exports.lineLength = lineLength;
exports.parseNudges = parseNudges;
exports.withNudge = withNudge;
exports.cleanTitle = cleanTitle;
exports.sameArtist = sameArtist;
exports.primaryArtist = primaryArtist;
exports.parseRecords = parseRecords;
exports.pickLyrics = pickLyrics;
exports.parseQuery = parseQuery;
exports.parseLyrics = parseLyrics;
exports.totalFromTimeInfo = totalFromTimeInfo;
exports.DURATION_TOLERANCE = 3;
const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
function parseLrc(lrc) {
    const offsetTag = /^\[offset:\s*([+-]?\d+)\s*\]/im.exec(lrc);
    const shift = offsetTag ? Number(offsetTag[1]) / 1000 : 0;
    const out = [];
    for (const raw of lrc.split(/\r?\n/)) {
        const stamps = [...raw.matchAll(STAMP)];
        if (!stamps.length)
            continue;
        const text = raw
            .replace(STAMP, '')
            .replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        for (const m of stamps) {
            const time = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(`0.${m[3]}`) : 0) - shift;
            out.push({ time: Math.max(0, time), text });
        }
    }
    out.sort((a, b) => a.time - b.time);
    return out.filter((l, i) => l.text || (i > 0 && out[i - 1].text));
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
function withIntro(lines) {
    return lines.length && lines[0].time > INTRO ? [{ time: 0, text: '' }, ...lines] : [...lines];
}
function lineLength(lines, i) {
    const [now, next] = [lines[i], lines[i + 1]];
    return now && next ? next.time - now.time : null;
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
const lyricText = (v) => (typeof v === 'string' && v.trim() ? v.slice(0, 100_000) : null);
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
        });
    }
    return out;
}
function pickLyrics(records, duration, artist) {
    const fits = (r) => !duration || !r.duration || Math.abs(r.duration - duration) <= exports.DURATION_TOLERANCE;
    const gap = (r) => (duration && r.duration ? Math.abs(r.duration - duration) : 0);
    const near = records.filter(fits).sort((a, b) => gap(a) - gap(b));
    const synced = near.find((r) => r.syncedLyrics);
    if (synced) {
        const lines = parseLrc(synced.syncedLyrics);
        if (lines.some((l) => l.text))
            return { kind: 'synced', lines };
    }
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
                    .map((l) => ({ time: l.time, text: l.text })),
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
"shared/lyrics-cache.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LYRICS_KEY = void 0;
exports.parseCache = parseCache;
exports.fromCache = fromCache;
exports.withLyrics = withLyrics;
const lyrics_ts_1 = __r("shared/lyrics.ts");
exports.LYRICS_KEY = 'frost:lyrics';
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
const room = new room_ts_1.Room(lyrics, saveReadings, practice);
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
const dom_ts_1 = __r("content/dom.ts");
const lyrics_ts_1 = __r("content/lyrics.ts");
const track_ts_1 = __r("content/track.ts");
class Caption {
    store;
    el;
    enabled = false;
    shown = '';
    constructor(store, onOpen) {
        this.store = store;
        this.el = (0, dom_ts_1.h)('button', { id: 'frst-caption', type: 'button', title: 'Open lyrics', hidden: true });
        this.el.addEventListener('click', onOpen);
        document.addEventListener('timeupdate', () => this.tick(), true);
        document.addEventListener('pause', () => this.tick(), true);
        store.subscribe(() => this.tick());
    }
    setEnabled(on) {
        this.enabled = on;
        this.tick();
    }
    tick() {
        const now = this.enabled && (0, track_ts_1.isPlaying)() ? ((0, lyrics_ts_1.currentLines)(this.store)?.now ?? '') : '';
        const text = now === '♪' ? '' : now;
        this.el.hidden = !text;
        if (!text || text === this.shown)
            return;
        this.shown = text;
        this.el.replaceChildren((0, dom_ts_1.h)('span', {}, text));
        this.el.setAttribute('aria-label', `Lyrics: ${text}. Open lyrics`);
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
"content/lyrics.ts":(exports,__r)=>{"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LyricsView = exports.LyricsStore = void 0;
exports.currentLines = currentLines;
const lyrics_ts_1 = __r("shared/lyrics.ts");
const player_ts_1 = __r("shared/player.ts");
const romanize_ts_1 = __r("shared/romanize.ts");
const dom_ts_1 = __r("content/dom.ts");
const track_ts_1 = __r("content/track.ts");
const translate_ts_1 = __r("content/translate.ts");
const LEAD = 0.2;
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
    time() {
        return ((0, track_ts_1.media)()?.currentTime ?? 0) + LEAD - this.nudge;
    }
    jump(line) {
        (0, track_ts_1.seek)(line.time + this.nudge);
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
        if (s.kind === 'synced')
            s = { ...s, lines: (0, lyrics_ts_1.withIntro)(s.lines) };
        this.state = s;
        this.roman = (0, romanize_ts_1.romanizeAll)(this.lines());
        this.startTranslating(false);
        this.tell();
    }
    lines() {
        if (this.state.kind === 'synced')
            return this.state.lines.map((l) => l.text);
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
class LyricsView {
    store;
    save;
    el;
    scroller = (0, dom_ts_1.h)('div', { class: 'frst-ly-scroll' });
    tools = (0, dom_ts_1.h)('div', { class: 'frst-ly-tools', role: 'toolbar', 'aria-label': 'Lyrics options' });
    lines = [];
    rows = [];
    shown = null;
    current = -2;
    timer = 0;
    visible = false;
    browsingUntil = 0;
    toolsShown = '';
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
        for (const e of ['play', 'pause', 'ratechange'])
            document.addEventListener(e, () => this.follow(), true);
        document.addEventListener('seeked', () => this.refresh(), true);
        new IntersectionObserver(([e]) => {
            this.visible = e.isIntersecting;
            if (this.visible)
                this.refresh();
            else
                this.follow();
        }).observe(this.el);
        store.subscribe(() => this.sync());
    }
    refresh() {
        this.current = -2;
        this.follow(true);
    }
    sync() {
        if (this.store.state !== this.shown)
            this.render(this.store.state);
        this.paintReadings();
        this.renderTools();
        this.follow();
    }
    render(s) {
        this.shown = s;
        this.lines = [];
        this.rows = [];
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
                this.rows = this.store.lines().map((ln) => (0, dom_ts_1.h)('p', { class: `frst-ly-line is-plain${ln.trim() ? '' : ' is-gap'}` }, (0, dom_ts_1.h)('span', {}, ln)));
                return this.scroller.replaceChildren(...this.rows, credit());
            case 'synced':
                this.lines = s.lines;
                this.rows = s.lines.map((ln) => {
                    const row = (0, dom_ts_1.h)('button', { type: 'button', class: `frst-ly-line${ln.text ? '' : ' is-gap'}`, 'aria-label': ln.text ? undefined : 'Instrumental break' }, ln.text ? (0, dom_ts_1.h)('span', {}, ln.text) : (0, dom_ts_1.h)('span', { class: 'frst-ly-dots', 'aria-hidden': 'true' }, (0, dom_ts_1.h)('i'), (0, dom_ts_1.h)('i'), (0, dom_ts_1.h)('i')));
                    row.addEventListener('click', () => {
                        this.store.jump(ln);
                        this.browsingUntil = 0;
                        this.el.classList.remove('is-browsing');
                        if (!(0, track_ts_1.isPlaying)())
                            (0, track_ts_1.media)()?.play().catch((err) => console.warn('Frost: could not resume playback', err));
                    });
                    return row;
                });
                this.scroller.replaceChildren((0, dom_ts_1.h)('div', { class: 'frst-ly-pad' }), ...this.rows, credit(), (0, dom_ts_1.h)('div', { class: 'frst-ly-pad' }));
        }
    }
    paintReadings() {
        const { readings, roman, translated } = this.store;
        this.rows.forEach((row, i) => {
            for (const [kind, text] of [
                ['roman', readings.romanize ? roman?.[i] : null],
                ['translation', readings.translate ? translated[i] : null],
            ]) {
                const had = row.querySelector(`.is-${kind}`);
                if (!text)
                    had?.remove();
                else if (had) {
                    if (had.textContent !== text)
                        had.textContent = text;
                }
                else {
                    const sub = (0, dom_ts_1.h)('span', { class: `frst-ly-sub is-${kind}` }, text);
                    if (kind === 'translation')
                        sub.lang = navigator.language;
                    row.append(sub);
                }
            }
        });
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
    follow(force = false) {
        window.clearTimeout(this.timer);
        if (!this.visible || !this.lines.length)
            return;
        this.tick(force);
        if (!(0, track_ts_1.isPlaying)() && !this.browsingUntil)
            return;
        const next = this.lines[this.current + 1];
        const wait = next && (0, track_ts_1.isPlaying)() ? ((next.time - this.store.time()) / ((0, track_ts_1.media)()?.playbackRate || 1)) * 1000 : 5000;
        const browse = this.browsingUntil ? this.browsingUntil - performance.now() : 5000;
        this.timer = window.setTimeout(() => this.follow(), Math.max(16, Math.min(wait, browse, 5000)));
    }
    tick(force) {
        if (this.browsingUntil && performance.now() >= this.browsingUntil) {
            this.browsingUntil = 0;
            this.el.classList.remove('is-browsing');
            force = true;
        }
        const now = this.store.time();
        const i = (0, lyrics_ts_1.lineAt)(this.lines, now);
        if (i === this.current && !force)
            return;
        this.current = i;
        this.rows.forEach((row, k) => {
            const d = k - i;
            row.classList.toggle('is-active', d === 0);
            row.classList.toggle('is-past', d < 0);
            if (d === 0)
                row.setAttribute('aria-current', 'true');
            else
                row.removeAttribute('aria-current');
            row.style.setProperty('--frst-ly-d', String(Math.min(4, Math.abs(d))));
        });
        const row = this.rows[Math.max(0, i)];
        if (i >= 0 && row.classList.contains('is-gap')) {
            const rate = (0, track_ts_1.media)()?.playbackRate || 1;
            row.style.setProperty('--frst-gap', `${((0, lyrics_ts_1.lineLength)(this.lines, i) ?? 6) / rate}s`);
            row.style.setProperty('--frst-gap-at', `${(this.lines[i].time - now) / rate}s`);
        }
        if (this.browsingUntil || !this.scroller.clientHeight)
            return;
        const top = row.offsetTop - this.scroller.clientHeight * 0.36 + row.offsetHeight / 2;
        const smooth = !force && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.scroller.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'instant' });
    }
}
exports.LyricsView = LyricsView;
function credit() {
    return (0, dom_ts_1.h)('p', { class: 'frst-ly-credit' }, 'Lyrics from LRCLIB');
}
const LAST_LINE = 12;
function currentLines(store) {
    const s = store.state;
    if (s.kind !== 'synced')
        return null;
    const t = store.time();
    const i = (0, lyrics_ts_1.lineAt)(s.lines, t);
    if (i === s.lines.length - 1 && t - (s.lines[i]?.time ?? 0) > LAST_LINE)
        return { now: '', next: '' };
    const at = (k) => (store.readings.romanize && store.roman?.[k]) || (s.lines[k]?.text ?? '');
    return { now: i < 0 ? '' : at(i) || '♪', next: at(i + 1) };
}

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
"content/mini.ts":(exports,__r)=>{"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MiniPlayer = void 0;
const art_ts_1 = __r("shared/art.ts");
const dom_ts_1 = __r("content/dom.ts");
const lyrics_ts_1 = __r("content/lyrics.ts");
const mini_css_1 = __importDefault(__r("content/mini.css"));
const track_ts_1 = __r("content/track.ts");
function docPip() {
    const v = Reflect.get(window, 'documentPictureInPicture');
    return v && typeof v === 'object' && 'requestWindow' in v ? v : null;
}
class MiniPlayer {
    lyrics;
    win = null;
    els = null;
    vars = {};
    scrubbing = false;
    liked;
    onTime = () => this.progress();
    onPlay = () => this.playState();
    constructor(lyrics) {
        this.lyrics = lyrics;
        lyrics.subscribe(() => this.progress());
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
        const win = await pip.requestWindow({ width: 320, height: 400 });
        this.win = win;
        const doc = win.document;
        doc.title = 'Frost by Apurva';
        const style = doc.createElement('style');
        style.textContent = mini_css_1.default;
        doc.head.append(style);
        doc.body.append(this.build());
        this.paint(this.vars);
        this.update((0, track_ts_1.readTrack)());
        document.addEventListener('timeupdate', this.onTime, true);
        document.addEventListener('play', this.onPlay, true);
        document.addEventListener('pause', this.onPlay, true);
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
        this.progress();
        this.playState();
    }
    teardown() {
        document.removeEventListener('timeupdate', this.onTime, true);
        document.removeEventListener('play', this.onPlay, true);
        document.removeEventListener('pause', this.onPlay, true);
        this.win = null;
        this.els = null;
        this.liked = undefined;
    }
    build() {
        const btn = (cls, label, path, onClick) => {
            const b = (0, dom_ts_1.h)('button', { class: cls, type: 'button', 'aria-label': label, title: label }, (0, dom_ts_1.icon)(path));
            b.addEventListener('click', onClick);
            return b;
        };
        const bg = (0, dom_ts_1.h)('div', { class: 'bg', 'aria-hidden': 'true' });
        const img = (0, dom_ts_1.h)('img', { alt: '', draggable: 'false' });
        const title = (0, dom_ts_1.h)('p', { class: 'title' });
        const artist = (0, dom_ts_1.h)('p', { class: 'artist' });
        const line = (0, dom_ts_1.h)('p', { class: 'line' });
        const next = (0, dom_ts_1.h)('p', { class: 'line-next' });
        const now = (0, dom_ts_1.h)('span', { class: 'time' }, '0:00');
        const total = (0, dom_ts_1.h)('span', { class: 'time' }, '0:00');
        const bar = (0, dom_ts_1.h)('input', { class: 'bar', type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Seek' });
        bar.addEventListener('input', () => {
            this.scrubbing = true;
            const d = (0, track_ts_1.songLength)();
            now.textContent = (0, art_ts_1.formatTime)((Number(bar.value) / 1000) * d);
        });
        bar.addEventListener('change', () => {
            const d = (0, track_ts_1.songLength)();
            (0, track_ts_1.seek)((Number(bar.value) / 1000) * d);
            this.scrubbing = false;
        });
        const play = btn('ctl play', 'Play', dom_ts_1.ICONS.play, () => (0, track_ts_1.press)('play'));
        const likeBtn = btn('ctl like', 'Like', dom_ts_1.ICONS.like, () => {
            (0, track_ts_1.like)();
            window.setTimeout(() => this.likeState(), 300);
        });
        const root = (0, dom_ts_1.h)('main', { class: 'mini' }, bg, (0, dom_ts_1.h)('div', { class: 'art' }, img), (0, dom_ts_1.h)('div', { class: 'meta' }, (0, dom_ts_1.h)('div', { class: 'text' }, title, artist), likeBtn), (0, dom_ts_1.h)('div', { class: 'lyric', 'aria-live': 'off' }, line, next), (0, dom_ts_1.h)('div', { class: 'track' }, now, bar, total), (0, dom_ts_1.h)('div', { class: 'ctls' }, btn('ctl', 'Previous', dom_ts_1.ICONS.prev, () => (0, track_ts_1.press)('prev')), play, btn('ctl', 'Next', dom_ts_1.ICONS.next, () => (0, track_ts_1.press)('next'))));
        this.els = { root, bg, img, title, artist, line, next, now, total, bar, play, like: likeBtn };
        return root;
    }
    progress() {
        const e = this.els;
        if (!e)
            return;
        const m = (0, track_ts_1.media)();
        const t = m?.currentTime ?? 0;
        const d = (0, track_ts_1.songLength)();
        if (!this.scrubbing) {
            e.now.textContent = (0, art_ts_1.formatTime)(t);
            e.bar.value = String(d ? Math.round((t / d) * 1000) : 0);
        }
        e.total.textContent = (0, art_ts_1.formatTime)(d);
        e.bar.style.setProperty('--fill', `${d ? (t / d) * 100 : 0}%`);
        const lines = (0, lyrics_ts_1.currentLines)(this.lyrics);
        e.root.classList.toggle('has-lyric', !!lines?.now);
        if (lines && e.line.textContent !== lines.now) {
            e.line.textContent = lines.now;
            e.next.textContent = lines.next;
        }
        this.likeState();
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
        e.like.replaceChildren((0, dom_ts_1.icon)(liked ? dom_ts_1.ICONS.liked : dom_ts_1.ICONS.like));
        e.like.title = liked ? 'Remove like' : 'Like';
    }
    playState() {
        const e = this.els;
        if (!e)
            return;
        const playing = (0, track_ts_1.isPlaying)();
        e.root.classList.toggle('is-playing', playing);
        e.play.replaceChildren((0, dom_ts_1.icon)(playing ? dom_ts_1.ICONS.pause : dom_ts_1.ICONS.play));
        e.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        e.play.title = playing ? 'Pause' : 'Play';
    }
    onKey(e) {
        if (e.metaKey || e.ctrlKey || e.altKey)
            return;
        const keys = {
            Space: () => (0, track_ts_1.press)('play'),
            ArrowLeft: () => (0, track_ts_1.press)('prev'),
            ArrowRight: () => (0, track_ts_1.press)('next'),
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

},
"content/mini.css":(exports,__r)=>{exports.default="/* Frost's mini player, injected into its Picture-in-Picture window as a <style>. */\n\n:root {\n  --frst-bg: #12141c;\n  --frst-surface: #1b1e28;\n  --frst-raised: #262a36;\n  --frst-text: rgba(247, 247, 247, 0.94);\n  --frst-text2: rgba(230, 230, 230, 0.62);\n  --frst-text3: rgba(217, 217, 217, 0.34);\n  --frst-sep: rgba(230, 230, 230, 0.1);\n  --frst-accent: #9db4ff;\n  --frst-on-accent: #0b0d14;\n  --frst-glow: rgba(157, 180, 255, 0.45);\n  --ease: cubic-bezier(0.22, 1, 0.36, 1);\n  color-scheme: dark;\n}\n* {\n  box-sizing: border-box;\n}\nhtml,\nbody {\n  margin: 0;\n  height: 100%;\n  overflow: hidden;\n  background: var(--frst-bg);\n  color: var(--frst-text);\n  font: 13px/1.35 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', Roboto, sans-serif;\n  -webkit-font-smoothing: antialiased;\n  user-select: none;\n}\nbutton {\n  all: unset;\n  box-sizing: border-box;\n  cursor: pointer;\n}\n:focus-visible {\n  outline: 2px solid var(--frst-accent);\n  outline-offset: 2px;\n}\n[hidden] {\n  display: none !important;\n}\n\n.mini {\n  position: relative;\n  isolation: isolate;\n  height: 100%;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  grid-template-rows: minmax(0, 1fr) auto auto auto auto;\n  gap: 10px;\n  padding: 16px 18px 14px;\n}\n.bg {\n  position: absolute;\n  inset: -30%;\n  z-index: -2;\n  background: radial-gradient(circle at 40% 30%, var(--frst-glow), transparent 65%) center / cover no-repeat;\n  filter: blur(42px) saturate(1.6);\n  opacity: 0.75;\n  transition: background-image 600ms ease;\n}\n.mini::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  z-index: -1;\n  background: linear-gradient(to bottom, color-mix(in srgb, var(--frst-bg) 25%, transparent), color-mix(in srgb, var(--frst-bg) 82%, transparent) 70%);\n}\n\n.art {\n  min-height: 0;\n  min-width: 0;\n  display: grid;\n  place-items: center;\n  /* The cover is the largest square that fits whatever room the window leaves it. */\n  container-type: size;\n}\n.art img {\n  width: min(100cqw, 100cqh);\n  height: min(100cqw, 100cqh);\n  object-fit: cover;\n  border-radius: 12px;\n  box-shadow: 0 22px 40px -18px var(--frst-glow), 0 12px 24px -12px rgba(0, 0, 0, 0.7), 0 0 0 0.5px rgba(255, 255, 255, 0.12);\n  transform: scale(0.94);\n  transition: transform 500ms var(--ease);\n}\n.is-playing .art img {\n  transform: none;\n}\n.art img:not([src]) {\n  visibility: hidden;\n}\n\n.meta {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n.text {\n  flex: 1;\n  min-width: 0;\n}\n.title,\n.artist {\n  margin: 0;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.title {\n  font-size: 15px;\n  font-weight: 650;\n  letter-spacing: -0.01em;\n}\n.artist {\n  color: var(--frst-text2);\n}\n\n.lyric {\n  display: none;\n  min-height: 2.6em;\n  text-align: center;\n}\n.has-lyric .lyric {\n  display: block;\n}\n.line,\n.line-next {\n  margin: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.line {\n  font-weight: 650;\n  font-size: 14px;\n  color: var(--frst-text);\n  /* The sung line may take two lines; only the preview of the next one is cut short. */\n  white-space: normal;\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n}\n.line-next {\n  font-size: 12px;\n  color: var(--frst-text3);\n}\n\n.track {\n  display: grid;\n  grid-template-columns: auto 1fr auto;\n  align-items: center;\n  gap: 8px;\n}\n.time {\n  font-size: 11px;\n  color: var(--frst-text2);\n  font-variant-numeric: tabular-nums;\n  min-width: 3.2ch;\n}\n.time:last-child {\n  text-align: right;\n}\n.bar {\n  -webkit-appearance: none;\n  appearance: none;\n  width: 100%;\n  height: 16px;\n  margin: 0;\n  background: transparent;\n  cursor: pointer;\n}\n.bar::-webkit-slider-runnable-track {\n  height: 4px;\n  border-radius: 999px;\n  background: linear-gradient(to right, var(--frst-text) var(--fill, 0%), color-mix(in srgb, var(--frst-text) 20%, transparent) var(--fill, 0%));\n}\n.bar::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  width: 12px;\n  height: 12px;\n  margin-top: -4px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);\n  transform: scale(0);\n  transition: transform 160ms var(--ease);\n}\n.bar:hover::-webkit-slider-thumb,\n.bar:focus-visible::-webkit-slider-thumb,\n.bar:active::-webkit-slider-thumb {\n  transform: none;\n}\n\n.ctls {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 18px;\n}\n.ctl {\n  width: 38px;\n  height: 38px;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  color: var(--frst-text);\n  transition: background 160ms ease, transform 160ms var(--ease);\n}\n.ctl:hover {\n  background: color-mix(in srgb, var(--frst-text) 10%, transparent);\n}\n.ctl:active {\n  transform: scale(0.92);\n}\n.ctl svg {\n  width: 24px;\n  height: 24px;\n}\n.ctl.play {\n  width: 50px;\n  height: 50px;\n  background: var(--frst-text);\n  color: var(--frst-bg);\n  box-shadow: 0 10px 24px -10px var(--frst-glow);\n}\n.ctl.play:hover {\n  background: var(--frst-text);\n  transform: scale(1.05);\n}\n.ctl.play svg {\n  width: 26px;\n  height: 26px;\n}\n.ctl.like {\n  flex: none;\n  width: 32px;\n  height: 32px;\n  color: var(--frst-text2);\n}\n.ctl.like svg {\n  width: 19px;\n  height: 19px;\n}\n.ctl.like[aria-pressed='true'] {\n  color: var(--frst-accent);\n}\n\n/* A short, wide window becomes a strip: art on the left, everything else beside it. */\n@media (max-height: 260px) {\n  .mini {\n    grid-template-columns: auto minmax(0, 1fr);\n    grid-template-rows: auto auto 1fr;\n    column-gap: 14px;\n    row-gap: 6px;\n    padding: 12px 14px;\n  }\n  .art {\n    grid-row: 1 / 4;\n    align-self: stretch;\n    width: min(calc(100vh - 24px), 140px);\n  }\n  .meta,\n  .track,\n  .ctls {\n    grid-column: 2;\n  }\n  .lyric {\n    display: none !important;\n  }\n  .ctls {\n    justify-content: flex-start;\n    gap: 6px;\n  }\n  .ctl.play {\n    width: 40px;\n    height: 40px;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * {\n    transition: none !important;\n  }\n}\n"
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
const practice_ts_1 = __r("shared/practice.ts");
const backdrop_ts_1 = __r("content/backdrop.ts");
const commands_ts_1 = __r("content/commands.ts");
const dom_ts_1 = __r("content/dom.ts");
const lyrics_ts_1 = __r("content/lyrics.ts");
const track_ts_1 = __r("content/track.ts");
const visualizer_ts_1 = __r("content/visualizer.ts");
const IDLE_MS = 3500;
const REACH = 2;
const QUEUE_ROWS = 40;
const QUICK_SPEEDS = [1, 1.25, 1.5, 0.75];
class Room {
    lyrics;
    saveReadings;
    practice;
    root = null;
    els;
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
    scrubbing = false;
    idleTimer = 0;
    wake = null;
    wakeAsked = false;
    shown = false;
    constructor(lyrics, saveReadings, practice) {
        this.lyrics = lyrics;
        this.saveReadings = saveReadings;
        this.practice = practice;
        document.addEventListener('keydown', (e) => this.onKey(e), true);
        document.addEventListener('timeupdate', () => this.progress(), true);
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
        if (this.root) {
            this.els.lyricsBtn.hidden = !on;
            this.els.keys.textContent = this.keysHint();
        }
    }
    setLyricsMode(on) {
        this.lyricsMode = on && this.lyricsOn;
        if (!this.root)
            return;
        this.root.classList.toggle('is-lyrics', this.lyricsMode);
        this.els.lyricsBtn.setAttribute('aria-pressed', String(this.lyricsMode));
        if (this.lyricsMode) {
            this.lyricsView ??= new lyrics_ts_1.LyricsView(this.lyrics, this.saveReadings);
            if (!this.lyricsView.el.isConnected)
                this.root.querySelector('.frst-stage').append(this.lyricsView.el);
        }
        if (this.isOpen)
            this.renderFlow();
    }
    setQueueShown(on) {
        this.queueShown = on;
        this.root?.classList.toggle('is-queue', on);
        this.els.queueBtn.setAttribute('aria-pressed', String(on));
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
            if (!this.shown)
                root.hidden = true;
        }, 420);
        this.release?.();
        this.release = null;
        if (this.lastFocus instanceof HTMLElement)
            this.lastFocus.focus({ preventScroll: true });
    }
    update(track) {
        if (!this.root)
            return;
        const line = (el, text) => {
            if (el.textContent !== text)
                el.replaceChildren((0, dom_ts_1.h)('span', {}, text));
        };
        line(this.els.title, track?.title || 'Nothing playing');
        line(this.els.sub, [track?.artist, track?.album].filter(Boolean).join(' · ') || 'Play something on YouTube Music');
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
        this.progress();
        this.playState();
    }
    likeState() {
        if (!this.root || !this.isOpen)
            return;
        const liked = (0, track_ts_1.likeState)();
        const b = this.els.like;
        b.disabled = liked === null;
        if (b.getAttribute('aria-pressed') === String(!!liked))
            return;
        b.setAttribute('aria-pressed', String(!!liked));
        b.replaceChildren((0, dom_ts_1.icon)(liked ? dom_ts_1.ICONS.liked : dom_ts_1.ICONS.like));
        b.title = liked ? 'Remove like' : 'Like';
    }
    practiceState() {
        if (!this.root)
            return;
        const { loop, speed } = this.practice;
        const { a, b } = loop;
        const d = (0, track_ts_1.songLength)();
        const btn = this.els.loop;
        btn.setAttribute('aria-pressed', String(a !== null));
        btn.classList.toggle('is-waiting', a !== null && b === null);
        btn.title = `${a === null ? 'Repeat a section: press at its start' : b === null ? 'Now press at its end' : 'Stop repeating'} (${(0, commands_ts_1.altShift)('R')})`;
        btn.setAttribute('aria-label', btn.title);
        const bar = this.els.bar;
        bar.classList.toggle('has-loop', a !== null && d > 0);
        if (a !== null && d) {
            bar.style.setProperty('--from', `${(a / d) * 100}%`);
            bar.style.setProperty('--to', `${((b ?? a) / d) * 100}%`);
        }
        this.els.speed.textContent = (0, practice_ts_1.formatSpeed)(speed);
        this.els.speed.setAttribute('aria-label', `Speed: ${(0, practice_ts_1.formatSpeed)(speed)}. Change speed`);
        this.els.speed.classList.toggle('is-set', speed !== 1);
    }
    build() {
        if (this.root)
            return;
        const btn = (cls, label, face, onClick) => {
            const b = (0, dom_ts_1.h)('button', { class: cls, type: 'button', 'aria-label': label, title: label }, face && (0, dom_ts_1.icon)(face));
            b.addEventListener('click', onClick);
            return b;
        };
        const pill = (label, key, face, onClick) => {
            const b = (0, dom_ts_1.h)('button', { class: 'frst-room-pill', type: 'button', 'aria-pressed': 'false', title: `${label} (${key})` }, (0, dom_ts_1.icon)(face), (0, dom_ts_1.h)('span', {}, label));
            b.addEventListener('click', onClick);
            return b;
        };
        const flow = (0, dom_ts_1.h)('div', { class: 'frst-flow' });
        const title = (0, dom_ts_1.h)('h2', { class: 'frst-room-title' });
        const sub = (0, dom_ts_1.h)('p', { class: 'frst-room-sub' });
        const now = (0, dom_ts_1.h)('span', { class: 'frst-time' }, '0:00');
        const total = (0, dom_ts_1.h)('span', { class: 'frst-time' }, '0:00');
        const bar = (0, dom_ts_1.h)('input', { class: 'frst-track-bar', type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Seek' });
        bar.addEventListener('input', () => {
            this.scrubbing = true;
            const t = (Number(bar.value) / 1000) * (0, track_ts_1.songLength)();
            now.textContent = (0, art_ts_1.formatTime)(t);
            bar.style.setProperty('--fill', `${Number(bar.value) / 10}%`);
            bar.setAttribute('aria-valuetext', (0, art_ts_1.formatTime)(t));
        });
        bar.addEventListener('change', () => {
            (0, track_ts_1.seek)((Number(bar.value) / 1000) * (0, track_ts_1.songLength)());
            this.scrubbing = false;
        });
        const play = btn('frst-ctl frst-ctl-play', 'Play', dom_ts_1.ICONS.play, () => (0, track_ts_1.press)('play'));
        const likeBtn = btn('frst-ctl frst-ctl-small', 'Like', dom_ts_1.ICONS.like, () => (0, track_ts_1.like)());
        likeBtn.setAttribute('aria-pressed', 'false');
        const loop = btn('frst-ctl frst-ctl-small', 'Repeat a section', dom_ts_1.ICONS.loop, () => this.practice.mark());
        const speed = btn('frst-ctl frst-ctl-small frst-ctl-speed', 'Speed', null, () => {
            const i = QUICK_SPEEDS.indexOf(this.practice.speed);
            this.practice.setSpeed(QUICK_SPEEDS[(i + 1) % QUICK_SPEEDS.length]);
        });
        const screen = btn('frst-ctl frst-ctl-small', 'Full screen (F)', dom_ts_1.ICONS.expand, () => this.toggleScreen());
        const lyricsBtn = pill('Lyrics', 'L', dom_ts_1.ICONS.lyrics, () => this.setLyricsMode(!this.lyricsMode));
        lyricsBtn.hidden = !this.lyricsOn;
        const queueBtn = pill('Up next', 'Q', dom_ts_1.ICONS.queue, () => this.setQueueShown(!this.queueShown));
        const keys = (0, dom_ts_1.h)('span', { class: 'frst-room-keys' }, this.keysHint());
        const queue = (0, dom_ts_1.h)('aside', { class: 'frst-room-queue', 'aria-label': 'Up next', inert: true });
        const root = (0, dom_ts_1.h)('div', { id: 'frst-room', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Listening Room', tabindex: -1, hidden: true }, this.backdrop.el, (0, dom_ts_1.h)('div', { class: 'frst-room-shade' }), this.viz.el, (0, dom_ts_1.h)('header', { class: 'frst-room-top' }, btn('frst-room-close', 'Close Listening Room (Esc)', dom_ts_1.ICONS.close, () => this.close()), (0, dom_ts_1.h)('span', { class: 'frst-room-label' }, 'Listening Room · Frost by Apurva'), keys, lyricsBtn, queueBtn), (0, dom_ts_1.h)('div', { class: 'frst-stage' }, flow), queue, (0, dom_ts_1.h)('footer', { class: 'frst-room-dock' }, (0, dom_ts_1.h)('div', { class: 'frst-room-meta' }, title, sub), (0, dom_ts_1.h)('div', { class: 'frst-track' }, now, bar, total), (0, dom_ts_1.h)('div', { class: 'frst-ctls' }, likeBtn, loop, btn('frst-ctl', 'Previous', dom_ts_1.ICONS.prev, () => (0, track_ts_1.press)('prev')), play, btn('frst-ctl', 'Next', dom_ts_1.ICONS.next, () => (0, track_ts_1.press)('next')), speed, screen)));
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
        this.els = { flow, title, sub, now, total, bar, play, like: likeBtn, loop, speed, screen, lyricsBtn, queueBtn, queue, keys };
        this.setLyricsMode(this.lyricsMode);
    }
    keysHint() {
        return `Space play · ← → skip${this.lyricsOn ? ' · L lyrics' : ''} · Q up next · F full screen`;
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
    progress() {
        if (!this.root || !this.isOpen)
            return;
        const { now, total, bar } = this.els;
        const t = (0, track_ts_1.media)()?.currentTime ?? 0;
        const d = (0, track_ts_1.songLength)();
        total.textContent = (0, art_ts_1.formatTime)(d);
        bar.disabled = !d;
        if (this.scrubbing)
            return;
        now.textContent = (0, art_ts_1.formatTime)(t);
        bar.value = String(d ? Math.round((t / d) * 1000) : 0);
        bar.style.setProperty('--fill', `${d ? Math.min(100, (t / d) * 100) : 0}%`);
        bar.setAttribute('aria-valuetext', `${(0, art_ts_1.formatTime)(t)} of ${(0, art_ts_1.formatTime)(d)}`);
    }
    playState() {
        if (!this.root)
            return;
        const playing = (0, track_ts_1.isPlaying)();
        this.root.classList.toggle('is-playing', playing);
        const b = this.els.play;
        b.replaceChildren((0, dom_ts_1.icon)(playing ? dom_ts_1.ICONS.pause : dom_ts_1.ICONS.play));
        b.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        b.title = playing ? 'Pause' : 'Play';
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
            const busy = this.root?.querySelector('.frst-room-dock:hover, .frst-room-top:hover, .frst-room-queue:hover, :focus-visible');
            if (this.isOpen && (0, track_ts_1.isPlaying)() && !busy && !this.scrubbing)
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
        const full = !!document.fullscreenElement;
        this.els.screen.replaceChildren((0, dom_ts_1.icon)(full ? dom_ts_1.ICONS.shrink : dom_ts_1.ICONS.expand));
        this.els.screen.title = full ? 'Leave full screen (F)' : 'Full screen (F)';
        this.els.screen.setAttribute('aria-label', this.els.screen.title);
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
        if ((0, dom_ts_1.isTypingTarget)(e.target) && e.target !== this.els?.bar)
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
        if (e.code.startsWith('Arrow') && target === this.els.bar)
            return void e.stopPropagation();
        const nudge = (s) => (0, track_ts_1.seek)(((0, track_ts_1.media)()?.currentTime ?? 0) + s);
        const keys = {
            Escape: () => (this.queueShown ? this.setQueueShown(false) : this.close()),
            Space: () => (0, track_ts_1.press)('play'),
            ArrowLeft: () => (e.shiftKey ? nudge(-5) : (0, track_ts_1.press)('prev')),
            ArrowRight: () => (e.shiftKey ? nudge(5) : (0, track_ts_1.press)('next')),
            KeyL: () => this.setLyricsMode(!this.lyricsMode),
            KeyQ: () => this.setQueueShown(!this.queueShown),
            KeyF: () => this.toggleScreen(),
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
for (const c of [...document.documentElement.classList]) if (c.startsWith('fro' + 'st-')) document.documentElement.classList.remove(c); return 'started';
})()