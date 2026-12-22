import { build } from 'esbuild';
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import path from 'node:path';

// Maintainer command. The committed portable runtime needs no local build.
const dir = 'dist/assets', out = 'portable/runtime';
const files = await readdir(dir);
// Keep older content-addressed parts for previously downloaded launchers.
await mkdir(out, { recursive: true });
const sha = b => createHash('sha256').update(b).digest('hex');
const manifest = { version: 1, assets: {}, engines: {} };
async function store(name, bytes, mime) {
  const compressed = gzipSync(bytes, { level: 9 });
  const hash = sha(bytes), parts = [];
  for (let offset = 0, i = 0; offset < compressed.length; offset += 750000, i++) {
    const part = hash.slice(0, 20) + '.' + String(i).padStart(3, '0') + '.gzpart';
    await writeFile(path.join(out, part), compressed.subarray(offset, offset + 750000));
    parts.push(part);
  }
  manifest.assets[name] = { hash, size: bytes.length, mime, parts };
}
for (const f of files.filter(f => f.endsWith('.wasm'))) {
  await store(f, await readFile(path.join(dir, f)), 'application/wasm');
}
for (const kind of ['cad', 'pcb']) {
  const entry = files.find(f => f.startsWith(kind + '-worker-') && f.endsWith('.js'));
  if (!entry) throw new Error('Missing built ' + kind + ' worker');
  const result = await build({
    entryPoints: [path.join(dir, entry)], bundle: true, format: 'esm',
    platform: 'browser', target: 'es2022', write: false, external: ['node:*'],
    plugins: [{ name: 'portable-wasm', setup(b) {
      b.onLoad({ filter: /\.js$/ }, async args => {
        let contents = await readFile(args.path, 'utf8');
        contents = contents.replace(/new URL\("([^"]+\.wasm)",import\.meta\.url\)\.href/g,
          (_, f) => 'globalThis.__portableWasm[' + JSON.stringify(f) + ']');
        return { contents, loader: 'js', resolveDir: path.dirname(args.path) };
      });
    }}]
  });
  const name = kind + '.js';
  await store(name, result.outputFiles[0].contents, 'text/javascript');
  manifest.engines[kind] = name;
}
await writeFile('portable/runtime/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
