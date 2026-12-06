import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// The service worker is copied verbatim from public/, so inject the hashed build files here for first-visit offline.
function precacheList(): Plugin {
  return {
    name: 'precache-list',
    apply: 'build',
    writeBundle(options, bundle) {
      const file = join(options.dir ?? 'dist', 'sw.js');
      const src = readFileSync(file, 'utf-8');
      const token = "/*__PRECACHE__*/['./']";
      if (!src.includes(token)) throw new Error('precacheList: token missing in sw.js');
      const names = [...Object.keys(bundle), 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];
      const list = ['./', ...new Set(names)].filter((n) => n !== 'sw.js');
      writeFileSync(file, src.replace(token, JSON.stringify(list)));
    },
  };
}

export default defineConfig({ base: './', plugins: [precacheList()] });
