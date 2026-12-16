import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, 'dist');

// 1. Clean dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 2. Copy static Landing Page files to dist/
const landingEntries = [
  'index.html',
  'styles.css',
  'app.js',
  'logo.svg',
  'og-image.png',
  'assets',
  'locales',
  'videos',
  'downloads',
];
for (const entry of landingEntries) {
  const src = path.join(__dirname, entry);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(DIST, entry), { recursive: true });
}

// 3. Build standalone VitePress docs directly into dist/docs/
console.log('Building VitePress docs into dist/docs/...');
execSync('npx vitepress build docs-site', {
  cwd: __dirname,
  stdio: 'inherit',
});

console.log('✓ Combined build complete: dist/ (Landing Page) + dist/docs/ (VitePress Docs)');
