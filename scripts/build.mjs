// Builds the unpacked extension into dist/frost and zips it as dist/verglas-<version>.zip.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Chrome names an unpacked extension after its folder's path: a new folder name would be a new extension, with none of your history.
const out = join(root, 'dist', 'frost');
const { version } = JSON.parse(readFileSync(join(root, 'public', 'manifest.json'), 'utf8'));

rmSync(join(root, 'dist'), { recursive: true, force: true });
mkdirSync(join(out, 'fonts'), { recursive: true });

await build({
  entryPoints: {
    content: join(root, 'src/content/index.ts'),
    page: join(root, 'src/content/page.ts'),
    background: join(root, 'src/background/index.ts'),
    popup: join(root, 'src/popup/popup.ts'),
    replay: join(root, 'src/replay/replay.ts'),
    tab: join(root, 'src/tab/tab.ts'),
  },
  outdir: out,
  bundle: true,
  format: 'iife',
  target: 'chrome116',
  minify: true,
  legalComments: 'none',
  // The mini player's stylesheets are imported as strings and written into its own window.
  loader: { '.css': 'text' },
  logLevel: 'info',
});

cpSync(join(root, 'public'), out, { recursive: true });
cpSync(join(root, 'src/content/motion.css'), join(out, 'motion.css'));
cpSync(join(root, 'src/content/content.css'), join(out, 'content.css'));
cpSync(join(root, 'src/popup/popup.html'), join(out, 'popup.html'));
cpSync(join(root, 'src/popup/popup.css'), join(out, 'popup.css'));
cpSync(join(root, 'src/replay/replay.html'), join(out, 'replay.html'));
cpSync(join(root, 'src/replay/replay.css'), join(out, 'replay.css'));
cpSync(join(root, 'src/tab/tab.html'), join(out, 'tab.html'));
cpSync(join(root, 'src/tab/tab.css'), join(out, 'tab.css'));

const fonts = [
  ['@fontsource-variable/fraunces', ['fraunces-latin-wght-normal.woff2', 'fraunces-latin-wght-italic.woff2']],
  ['@fontsource-variable/figtree', ['figtree-latin-wght-normal.woff2']],
];
for (const [pkg, files] of fonts) {
  const dir = join(root, 'node_modules', pkg);
  for (const f of files) cpSync(join(dir, 'files', f), join(out, 'fonts', f));
  cpSync(join(dir, 'LICENSE'), join(out, 'fonts', `${pkg.split('/')[1]}-LICENSE.txt`));
}

execFileSync('zip', ['-qr', join(root, 'dist', `verglas-${version}.zip`), '.'], { cwd: out });
console.log(`Built dist/frost and dist/verglas-${version}.zip`);
