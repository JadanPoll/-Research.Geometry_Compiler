import { defineConfig } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const legacyFiles = [
  'engine.js','viewport.js','pcb.js','app.js','actions.js','kicad-viewer.js','portable.html','portable/THIRD_PARTY_NOTICES.md',
  'vendor/kicanvas/kicanvas.js','vendor/kicanvas/LICENSE.md','vendor/kicanvas/NOTICE.md'
];
export default defineConfig({
  base: './', publicDir: false,
  define: { global: 'globalThis' },
  worker: { format: 'es' },
  build: { target: 'esnext', rollupOptions: { input: { index: 'index.html', engines: 'engines.html' } } },
  plugins: [{
    name: 'copy-legacy-workspace',
    generateBundle() {
      for (const fileName of legacyFiles) this.emitFile({ type: 'asset', fileName, source: readFileSync(resolve(fileName)) });
      for (const name of readdirSync(resolve('portable/runtime'))) {
        const fileName = 'portable/runtime/' + name;
        this.emitFile({ type: 'asset', fileName, source: readFileSync(resolve(fileName)) });
      }
    }
  }]
});
