import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const packageInfo = JSON.parse(await readFile('package.json', 'utf8'));
const manifest = JSON.parse(await readFile('portable/runtime/manifest.json', 'utf8'));
const bundle = await build({
  entryPoints: ['src/portable/entry.js'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  write: false,
  define: { __RUNTIME_MANIFEST__: JSON.stringify(manifest) },
  plugins: [{
    name: 'portable-client',
    setup(builder) {
      builder.onResolve({ filter: /^\.\/engines\/client\.js$/ }, () => ({
        path: path.resolve('src/portable/client.js')
      }));
    }
  }]
});

function requireMarker(source, marker, replacement, label) {
  if (!source.includes(marker)) throw new Error(label + ' is missing ' + marker);
  return source.replace(marker, replacement);
}
function inlineScript(source) {
  return '<script>\n' + source.replace(/<\/script/gi, '<\\/script') + '\n</script>';
}

let shell = await readFile('src/portable/shell.html', 'utf8');
shell = requireMarker(shell, 'v__APP_VERSION__', 'v' + packageInfo.version, 'portable shell');
shell = requireMarker(shell, '<!-- PORTABLE_SCRIPT -->', inlineScript(bundle.outputFiles[0].text), 'portable shell');
const css = await readFile('src/workspace-layout.css', 'utf8');
const layout = await readFile('src/workspace-layout.js', 'utf8');
shell = requireMarker(shell, '<!-- WORKSPACE_STYLE -->', '<style>\n' + css + '\n</style>', 'portable shell');
shell = requireMarker(shell, '<!-- WORKSPACE_LAYOUT -->', inlineScript(layout), 'portable shell');
const interactionPaths = [
  'src/mesh-operations.js',
  'src/precision-tools.js',
  'src/kicad-workspace.js',
  'src/shop-floor.js',
  'src/diagnostics.js'
];
const interactions = await Promise.all(interactionPaths.map(file => readFile(file, 'utf8')));
shell = requireMarker(
  shell,
  '<!-- WORKSPACE_INTERACTIONS -->',
  interactions.map(inlineScript).join('\n'),
  'portable shell'
);
await writeFile('portable.html', shell);

const entryScript = [
  '(function(){',
  ' const source = decodeURIComponent(location.search.slice(1));',
  " if (location.hostname === 'htmlpreview.github.io') {",
  "  const target = source.replace(/\\/engines\\.html(?:[?#].*)?$/, '/portable.html');",
  "  if (target !== source) { location.replace(location.origin + '/?' + target); return; }",
  ' }',
  " location.replace(new URL('./portable.html', location.href).href);",
  '})();'
].join('\n');
const engineEntry = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Geometry Compiler</title></head><body><p>Opening the self-contained workspace… <a href="./portable.html">Open it here</a>.</p>' + inlineScript(entryScript) + '</body></html>';
await writeFile('engines.html', engineEntry);
