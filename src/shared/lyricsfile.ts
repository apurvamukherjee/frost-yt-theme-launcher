import type { LyricLine, Word } from './lyrics.ts';

/**
 * LRCLIB's Lyricsfile: the YAML that carries a time for every word, beside the older LRC text.
 * This reads the shape LRCLIB writes (one key to a line, `lines`, each with an optional `words`) and
 * nothing more of YAML. Anything it doesn't recognise makes it give up, and the plain LRC is used.
 */
export function parseLyricsfile(yaml: string): LyricLine[] | null {
  const rows = yaml.split(/\r?\n/);
  if (!rows.some((r) => /^version:\s*(['"]?)1\.0\1\s*$/.test(r))) return null;
  const from = rows.findIndex((r) => /^lines:\s*$/.test(r));
  if (from < 0) return null;

  const lines: LyricLine[] = [];
  let line: Partial<LyricLine> | null = null;
  let word: Partial<Word> | null = null;
  // How far the dash of a line, and of a word inside it, is indented.
  let lineDash = -1;
  let wordDash = -1;

  for (const row of rows.slice(from + 1)) {
    if (!row.trim()) continue;
    const m = /^( *)(- +)?([a-z_]+):(?: (.*))?$/.exec(row);
    if (!m) return null;
    const [, pad, dash, key, raw = ''] = m;
    const indent = pad.length;
    // Back at the left edge with a new key: the lines are over.
    if (!dash && indent === 0) break;
    if (dash) {
      if (lineDash < 0) lineDash = indent;
      if (indent === lineDash) {
        line = {};
        word = null;
        lines.push(line as LyricLine);
      } else {
        if (!line || indent < lineDash) return null;
        wordDash = indent;
        word = {};
        (line.words ??= []).push(word as Word);
      }
    } else if (indent <= wordDash) word = null;
    if (!line) return null;

    const into = word ?? line;
    if (key === 'text') {
      const text = scalar(raw);
      if (text === null) return null;
      into.text = text;
    } else if (key === 'start_ms' || key === 'end_ms') {
      if (raw === 'null' || raw === '~' || raw === '') continue;
      if (!/^\d+$/.test(raw)) return null;
      if (key === 'end_ms') into.end = Number(raw) / 1000;
      else if (word) word.start = Number(raw) / 1000;
      else line.time = Number(raw) / 1000;
    }
  }

  const whole = lines.filter((l) => Number.isFinite(l.time) && typeof l.text === 'string');
  if (!whole.length) return null;
  for (const l of whole) {
    l.text = l.text.replace(/\s+/g, ' ').trim();
    if (l.words && !l.words.every((w) => typeof w.text === 'string' && Number.isFinite(w.start))) delete l.words;
  }
  return whole.sort((a, b) => a.time - b.time);
}

/** One YAML string on one line, or null for a kind LRCLIB doesn't write here. */
function scalar(raw: string): string | null {
  const s = raw.trimEnd();
  if (s.startsWith("'")) return s.length > 1 && s.endsWith("'") ? s.slice(1, -1).replaceAll("''", "'") : null;
  if (s.startsWith('"')) {
    try {
      return JSON.parse(s) as string;
    } catch {
      return null;
    }
  }
  return /^[|>&*!]/.test(s) ? null : s;
}
