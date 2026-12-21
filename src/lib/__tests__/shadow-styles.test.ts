import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHADOW_STYLES } from '../../content/styles';

describe('Shadow DOM CSS contract', () => {
  it('defines every savu-* class referenced by content script modules in SHADOW_STYLES', () => {
    const definedClasses = new Set(
      [...SHADOW_STYLES.matchAll(/\.(savu-[a-z0-9_-]+)/g)].map((m) => m[1]),
    );

    const contentDir = resolve(process.cwd(), 'src/content');
    const files = [
      resolve(process.cwd(), 'src/entrypoints/content.ts'),
      ...readdirSync(contentDir)
        .filter((f) => f.endsWith('.ts') && f !== 'styles.ts')
        .map((f) => join(contentDir, f)),
    ];

    const missing: string[] = [];
    const attrOrQueryRe =
      /(?:className\s*=\s*['"`][^'"`]*|class="[^"]*|classList\.(?:add|remove|toggle|contains)\(['"][^'"]*|querySelector(?:All)?\(['"][^'"]*)/g;

    for (const file of files) {
      const src = readFileSync(file, 'utf-8');
      const referenced = new Set(
        [...src.matchAll(attrOrQueryRe)].flatMap((m) =>
          [...m[0].matchAll(/\b(savu-[a-z0-9_-]+)\b/g)].map((x) => x[1]),
        ),
      );
      for (const cls of referenced) {
        if (!definedClasses.has(cls)) {
          missing.push(`${file.replace(`${process.cwd()}/`, '')}: .${cls}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
