import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, fromHex } from '../src/shared/color.ts';
import { coverPalette, paletteToCss, staticPalette, THEMES, type Palette } from '../src/shared/themes.ts';

const readable = (p: Palette) => contrast(fromHex(p.accent), fromHex(p.bg));

test('every theme keeps its accent readable on its background', () => {
  for (const t of THEMES) assert.ok(readable(staticPalette(t, 'theme')) >= 4.5, t.id);
});

test('macOS accent override is applied (and lifted only if needed)', () => {
  const p = staticPalette(THEMES.find((t) => t.id === 'macos')!, 'orange');
  assert.equal(p.accent, '#ff9f0a');
});

test('cover palette follows the artwork and stays dark and readable', () => {
  const p = coverPalette({ dominant: [200, 40, 50], vibrant: [40, 200, 230] }, 'theme');
  const bg = fromHex(p.bg);
  assert.ok(bg[0] > bg[2], 'background leans red like the dominant colour');
  assert.ok(Math.max(...bg) < 40, 'background stays dark');
  assert.ok(readable(p) >= 4.5);
  const accent = fromHex(p.accent);
  assert.ok(accent[2] > accent[0], 'accent comes from the vibrant cyan');
});

test('grey artwork gives a quiet silver accent', () => {
  const p = coverPalette({ dominant: [40, 40, 40], vibrant: null }, 'theme');
  const [r, g, b] = fromHex(p.accent);
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 30);
});

test('paletteToCss names variables in kebab case', () => {
  const css = paletteToCss(staticPalette(THEMES[1], 'theme'));
  assert.ok('--frost-on-accent' in css && '--frost-text2' in css && '--frost-bg' in css);
});
