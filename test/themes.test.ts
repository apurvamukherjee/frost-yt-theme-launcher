import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, fromHex, type RGB } from '../src/shared/color.ts';
import { chosenTheme, coverPalette, paletteToCss, resolveMode, staticPalette, THEMES, type Palette } from '../src/shared/themes.ts';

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
  assert.ok('--verglas-on-accent' in css && '--verglas-text2' in css && '--verglas-bg' in css);
});

test('light mode keeps every theme readable and light', () => {
  for (const t of THEMES) {
    const p = staticPalette(t, 'theme', 'light');
    assert.ok(readable(p) >= 4.5, t.id);
    assert.ok(Math.min(...fromHex(p.bg)) > 200, `${t.id} background is light`);
  }
  const cover = coverPalette({ dominant: [200, 40, 50], vibrant: [40, 200, 230] }, 'theme', 'light');
  assert.ok(readable(cover) >= 4.5);
  assert.ok(Math.min(...fromHex(cover.bg)) > 200);
  assert.ok(readable(staticPalette(THEMES[1], 'yellow', 'light')) >= 4.5, 'bright accents darken on light');
});

test('auto appearance follows the system', () => {
  assert.equal(resolveMode('auto', true), 'dark');
  assert.equal(resolveMode('auto', false), 'light');
  assert.equal(resolveMode('light', true), 'light');
});

/** A see-through text colour as it looks once painted on `bg`. */
function painted(rgba: string, bg: RGB): RGB {
  const [r, g, b, a] = rgba.match(/[\d.]+/g)!.map(Number);
  return [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)];
}
const textContrast = (p: Palette, ink: 'text2' | 'text3', on: 'bg' | 'surface' | 'raised') => contrast(painted(p[ink], fromHex(p[on])), fromHex(p[on]));

test('quiet text is still readable on every surface of every theme', () => {
  for (const t of THEMES)
    for (const mode of ['dark', 'light'] as const) {
      const p = staticPalette(t, 'theme', mode);
      for (const on of ['bg', 'surface', 'raised'] as const) {
        assert.ok(textContrast(p, 'text2', on) >= 4.5, `${t.id} ${mode} text2 on ${on}: ${textContrast(p, 'text2', on).toFixed(2)}`);
        assert.ok(textContrast(p, 'text3', on) >= 3, `${t.id} ${mode} text3 on ${on}: ${textContrast(p, 'text3', on).toFixed(2)}`);
      }
    }
});

test('your own colours always make a readable theme', () => {
  for (let hue = 0; hue < 360; hue += 30)
    for (const depth of [0, 50, 100])
      for (const mode of ['dark', 'light'] as const) {
        const p = staticPalette(chosenTheme('custom', { hue, depth, accent: (hue + 180) % 360 }), 'theme', mode);
        assert.ok(readable(p) >= 4.5, `accent at ${hue}/${depth} ${mode}`);
        assert.ok(textContrast(p, 'text2', 'raised') >= 4.5, `text at ${hue}/${depth} ${mode}: ${textContrast(p, 'text2', 'raised').toFixed(2)}`);
      }
  assert.equal(chosenTheme('ember', { hue: 1, depth: 1, accent: 1 }).id, 'ember');
});

test('Onyx is true black', () => {
  assert.equal(staticPalette(chosenTheme('onyx', { hue: 0, depth: 0, accent: 0 }), 'theme').bg, '#000000');
});
