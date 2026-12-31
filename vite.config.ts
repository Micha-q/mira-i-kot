import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const BASE = '/mira-i-kot/';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

/** Собирает service worker со списком всех файлов сборки: игра целиком работает без сети. */
function swPlugin(): Plugin {
  return {
    name: 'mira-sw',
    apply: 'build',
    closeBundle() {
      const dist = join(process.cwd(), 'dist');
      const files = walk(dist).map((f) => relative(dist, f).replace(/\\/g, '/')).filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.startsWith('plain/'));
      const hash = createHash('sha256');
      for (const f of files.sort()) hash.update(f).update(readFileSync(join(dist, f)));
      const version = hash.digest('hex').slice(0, 12);
      const tpl = readFileSync(join(process.cwd(), 'src/sw.template.js'), 'utf8');
      writeFileSync(join(dist, 'sw.js'), tpl.replace('__FILES__', JSON.stringify(files)).replace('__CACHE__', `mira-shell-${version}`));
      writeFileSync(join(dist, 'version.json'), JSON.stringify({ version: pkg.version, build: version }));
    },
  };
}

export default defineConfig({
  base: BASE,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  plugins: [swPlugin()],
  test: { include: ['tests/unit/**/*.test.ts'], testTimeout: 120000 },
} as any);
