import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const manifest = JSON.parse(await readFile('portable/runtime/manifest.json', 'utf8'));
const bundle = await build({
  entryPoints: ['src/portable/entry.js'], bundle: true, format: 'iife',
  platform: 'browser', target: ['es2022'], write: false,
  define: { __RUNTIME_MANIFEST__: JSON.stringify(manifest) },
  plugins: [{ name: 'portable-client', setup(b) {
    b.onResolve({ filter: /^\.\/engines\/client\.js$/ }, args => ({
      path: path.resolve('src/portable/client.js')
    }));
  }}]
});
let shell = await readFile('src/portable/shell.html', 'utf8');
const js = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
shell = shell.replace('<!-- PORTABLE_SCRIPT -->', () => '<script>\n' + js + '\n</script>');
await writeFile('portable.html', shell);
