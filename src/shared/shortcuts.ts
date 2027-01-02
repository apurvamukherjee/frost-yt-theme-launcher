/** Every key Verglas answers to, for the places that list them. */
export interface Shortcut {
  does: string;
  /** The keys to press together, one cap each. Several choices are several lists. */
  keys: string[][];
}

const chord = (mac: boolean, key: string): string[] => (mac ? ['⌥', '⇧', key] : ['Alt', 'Shift', key]);

/** Anywhere on the YouTube Music page. */
export const pageShortcuts = (mac: boolean): Shortcut[] => [
  { does: 'Command bar', keys: [[mac ? '⌘' : 'Ctrl', 'K']] },
  { does: 'Listening Room', keys: [chord(mac, 'L')] },
  { does: 'Mini player', keys: [chord(mac, 'M')] },
  { does: 'Repeat a section: start, end, stop', keys: [chord(mac, 'R')] },
  { does: 'Slower or faster', keys: [chord(mac, ','), chord(mac, '.')] },
];

/** While the Listening Room is open. */
export const roomShortcuts = (mac: boolean): Shortcut[] => [
  { does: 'Play or pause', keys: [['Space']] },
  { does: 'Previous or next song', keys: [['←'], ['→']] },
  { does: 'Back or ahead 5 seconds', keys: [[mac ? '⇧' : 'Shift', '←'], [mac ? '⇧' : 'Shift', '→']] },
  { does: 'Louder or quieter', keys: [['↑'], ['↓']] },
  { does: 'Louder or quieter by 1%', keys: [[mac ? '⇧' : 'Shift', '↑'], [mac ? '⇧' : 'Shift', '↓']] },
  { does: 'Mute', keys: [['M']] },
  { does: 'Lyrics', keys: [['L']] },
  { does: 'Up next', keys: [['Q']] },
  { does: 'Full screen', keys: [['F']] },
  { does: 'This list', keys: [['I']] },
  { does: 'Close', keys: [['Esc']] },
];

export const miniShortcuts: Shortcut[] = [
  { does: 'Play or pause', keys: [['Space']] },
  { does: 'Previous or next song', keys: [['←'], ['→']] },
];

/** Chrome writes a shortcut as "⇧⌘8" on a Mac and "Ctrl+Shift+8" elsewhere. */
export const caps = (shortcut: string): string[] => (shortcut.includes('+') && shortcut.length > 1 ? shortcut.split('+') : [...shortcut.matchAll(/[⌘⌥⇧⌃]|[^⌘⌥⇧⌃]+/gu)].map((m) => m[0]));

/** A shortcut Chrome itself listens for, even while another app is in front. */
export interface GlobalShortcut {
  does: string;
  /** Empty when none is set. */
  keys: string;
}

export function parseGlobals(v: unknown): GlobalShortcut[] {
  if (!Array.isArray(v)) return [];
  return v.filter((s): s is GlobalShortcut => !!s && typeof s === 'object' && typeof (s as GlobalShortcut).does === 'string' && typeof (s as GlobalShortcut).keys === 'string');
}
