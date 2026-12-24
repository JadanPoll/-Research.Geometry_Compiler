import './diagnostics.js';
import { installWorkspaceBridge } from './workspace-bridge.js';
import '../engine.js';
import '../viewport.js';
import { EngineClient } from './engines/client.js';
import { catalog } from './examples/catalog.js';
import { installGallery } from './examples/gallery.js';
import { installControls } from './controls/workspace.js';
import { installDiagramNavigation } from './controls/diagram.js';
const $ = id => document.getElementById(id);
const clients = { cad: new EngineClient('cad'), pcb: new EngineClient('pcb') };
const examples = Object.fromEntries(['cad','pcb'].map(kind =>
  [kind, catalog.filter(x => x.kind === kind).map(x => [x.title, x.document])]));
let controls = null, meshOnly = false, diagram = null;
let mode = 'cad', generation = 0, result = null, imageUrl = null, view = null, pcbView = 'pcb';
const status = s => $('status').textContent = s;
const read = () => JSON.parse($('document').value);
function save(name, blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function invalidate() {
  result = null;
  for (const id of ['step','stl','gerber','circuit']) $(id).disabled = true;
}
function selectMode(next) {
  window.dispatchEvent(new Event('geometry-document-reset'));
  generation++; clients[mode].stop(); mode = next; invalidate();
  if ($('commandBar')) $('commandBar').hidden = mode !== 'cad';
  $('cad').setAttribute('aria-pressed', mode === 'cad');
  $('pcb').setAttribute('aria-pressed', mode === 'pcb');
  $('openStep').hidden = mode !== 'cad';
  $('cadStage').hidden = mode !== 'cad'; $('pcbStage').hidden = mode !== 'pcb';
  for (const id of ['fit','step','stl']) $(id).hidden = mode !== 'cad';
  for (const id of ['boardView','schematicView','gerber','circuit','pcbFit']) $(id).hidden = mode !== 'pcb';
  $('example').replaceChildren(...examples[mode].map(([label], i) => {
    const option = document.createElement('option'); option.value = i; option.textContent = label; return option;
  }));
  loadExample(); $('issues').hidden = true; $('cancel').disabled = true; $('run').disabled = false;
  view?.drawSoon(); status('Choose an example and generate it.');
  window.dispatchEvent(new Event('geometry-workspace-change'));
}
function loadExample() {
  meshOnly = false;
  $('document').value = JSON.stringify(examples[mode][Number($('example').value)][1], null, 2);
  invalidate();
}
try {
  view = new Viewport($('view'), face => window.dispatchEvent(new CustomEvent('geometry-pick', { detail: face })), status);
  view.showEdges = false;
} catch (e) { status(e.message); }
function showPcb() {
  if (!result || mode !== 'pcb') return;
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = URL.createObjectURL(new Blob([pcbView === 'pcb' ? result.pcbSvg : result.schematicSvg], { type: 'image/svg+xml' }));
  $('svg').src = imageUrl; diagram?.reset();
  $('boardView').setAttribute('aria-pressed', pcbView === 'pcb');
  $('schematicView').setAttribute('aria-pressed', pcbView === 'schematic');
}
$('cad').onclick = () => { clearExampleLink(); controls?.checkpoint(); selectMode('cad'); };
$('pcb').onclick = () => { clearExampleLink(); controls?.checkpoint(); selectMode('pcb'); };
$('example').onchange = () => { clearExampleLink(); controls?.checkpoint(); loadExample(); };
function clearExampleLink() {
  if (location.hash.startsWith('#example=')) {
    const url = new URL(location.href); url.hash = '';
    try { history.replaceState(null, '', url.href); } catch {}
  }
}
function stopGeneration() {
  generation++; clients[mode].stop(); $('run').disabled = false; $('cancel').disabled = true;
}
$('document').oninput = () => {
  clearExampleLink(); meshOnly = false;
  status("Document changed. Generate to update the preview.");
  if (!$('cancel').disabled) stopGeneration();
  invalidate();
};
$('run').onclick = async () => {
  window.dispatchEvent(new Event('geometry-document-reset'));
  const ticket = ++generation, current = mode;
  invalidate(); $('issues').hidden = true;
  try {
    const doc = read();
    $('run').disabled = true; $('cancel').disabled = false;
    status('Generating locally. The first engine load may take a moment.');
    const out = await clients[current].request(doc);
    if (ticket !== generation) return;
    result = out; meshOnly = false; $('save').disabled = false;
    if (current === 'cad') {
      const v = out.mesh.vertices, t = out.mesh.triangles, mesh = { vertices: [], faces: [] };
      for (let i = 0; i < v.length; i += 3) mesh.vertices.push(v.slice(i, i + 3));
      for (let i = 0; i < t.length; i += 3) mesh.faces.push(t.slice(i, i + 3));
      view?.update(mesh, null); view?.fit(mesh);
      $('step').disabled = $('stl').disabled = false;
      status(out.statistics.triangles + ' display triangles · solid exports ready.');
    } else {
      pcbView = 'pcb'; showPcb();
      $('circuit').disabled = false; $('gerber').disabled = out.issues.length > 0;
      $('issues').hidden = !out.issues.length;
      $('issues').textContent = JSON.stringify(out.issues, null, 2);
      status(out.issues.length ? out.issues.length + ' reported design errors. Review before fabrication.' : 'Board generated. Inspect the layout before fabrication.');
    }
  } catch (e) { if (ticket === generation) status(e.message); }
  finally { if (ticket === generation) { $('run').disabled = false; $('cancel').disabled = true; window.dispatchEvent(new Event('geometry-workspace-change')); } }
};
$('cancel').onclick = () => {
  generation++; clients[mode].stop(); $('cancel').disabled = true; $('run').disabled = false; status('Generation cancelled.');
};
$('fit').onclick = () => view?.fit(view.mesh);
$('pcbFit').onclick = () => diagram?.reset();
$('boardView').onclick = () => { pcbView = 'pcb'; showPcb(); };
$('schematicView').onclick = () => { pcbView = 'schematic'; showPcb(); };
$('step').onclick = () => result && save('model.step', result.step);
$('stl').onclick = () => result && save('model.stl', result.stl);
$('circuit').onclick = () => result && save('board.circuit.json', new Blob([JSON.stringify(result.circuitJson)], { type: 'application/json' }));
$('gerber').onclick = async () => {
  try {
    $('gerber').disabled = true; status('Preparing fabrication files…');
    const zip = await clients.pcb.request(null, 'gerbers');
    save('board-gerbers.zip', zip); status('Gerber archive prepared. Inspect layers and drills before ordering.');
  } catch (e) { status(e.message); }
  finally { $('gerber').disabled = !result || mode !== 'pcb' || result.issues.length > 0; }
};
$('save').onclick = () => { try { save(mode + '.json', new Blob([JSON.stringify(read(), null, 2)], { type: 'application/json' })); } catch (e) { status(e.message); } };
$('open').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const doc = JSON.parse(await f.text());
    const next = doc.schema === 'geometry-compiler.cad.v1' ? 'cad' : doc.schema === 'geometry-compiler.pcb.v1' ? 'pcb' : null;
    if (!next) throw new Error('Unsupported document.');
    clearExampleLink(); selectMode(next); $('document').value = JSON.stringify(doc, null, 2); status('Document opened. Generate to evaluate it.');
  } catch (err) { status(err.message); }
};
selectMode('cad');

$('openStep').onclick = () => $('stepFile').click();
$('stepFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 20000000) { status('STEP file exceeds 20 MB.'); return; }
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const doc = { schema: 'geometry-compiler.cad.v1', parameters: {}, features: [{ id: 'imported', op: 'importStep', base64: btoa(binary) }], output: 'imported' };
    invalidate(); $('document').value = JSON.stringify(doc, null, 2); status('STEP added to the document. Generate to inspect it.');
  } catch (err) { status(err.message); }
};

// Shared entry for files selected in the repository browser.
window.openEngineeringFile = async function(name, bytes) {
  clearExampleLink();
  try {
    if (/\.stl$/i.test(name)) {
      const mesh = Geometry.parseSTL(bytes);
      selectMode('cad'); meshOnly = true;
      view?.update(mesh, null); view?.fit(mesh);
      result = { stl: new Blob([bytes], { type: 'model/stl' }) };
      $('stl').disabled = false;
      status('STL opened for inspection. Solid operations require a CAD document or STEP.');
      $('cadStage').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    } else if (/\.(step|stp)$/i.test(name)) {
      if (bytes.byteLength > 20000000) throw new Error('STEP file exceeds 20 MB.');
      const data = new Uint8Array(bytes);
      let binary = '';
      for (let i = 0; i < data.length; i += 8192) binary += String.fromCharCode(...data.subarray(i, i + 8192));
      selectMode('cad');
      $('document').value = JSON.stringify({ schema: 'geometry-compiler.cad.v1', parameters: {}, features: [{ id: 'imported', op: 'importStep', base64: btoa(binary) }], output: 'imported' }, null, 2);
    } else if (/\.json$/i.test(name)) {
      const doc = JSON.parse(new TextDecoder().decode(bytes));
      const next = doc.schema === 'geometry-compiler.cad.v1' ? 'cad' : doc.schema === 'geometry-compiler.pcb.v1' ? 'pcb' : null;
      if (!next) throw new Error('This JSON is not a supported engineering document.');
      selectMode(next); $('document').value = JSON.stringify(doc, null, 2);
    } else throw new Error('Unsupported engineering document.');
    status('File opened. Generate to evaluate it.');
    document.getElementById('document').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (e) { status(e.message); }
};

const localFile = $('portableFile');
if (localFile) {
  $('portableOpen').onclick = () => localFile.click();
  localFile.onchange = async () => {
    const file = localFile.files[0]; localFile.value = '';
    if (!file) return;
    if (file.size > 20000000) { status('File exceeds 20 MB.'); return; }
    try { await window.openEngineeringFile(file.name, await file.arrayBuffer()); }
    catch (e) { status(e.message); }
  };
}

function openCatalog(id) {
  const entry = catalog.find(x => x.id === id);
  if (!entry) return;
  controls?.checkpoint();
  selectMode(entry.kind);
  $('example').value = String(catalog.filter(x => x.kind === entry.kind).findIndex(x => x.id === id));
  loadExample(); $('run').click();
}
diagram = installDiagramNavigation($('pcbStage'), $('svg'));
controls = installControls({
  getSnapshot: () => ({ mode, text: $('document').value }),
  restore: state => {
    clearExampleLink(); selectMode(state.mode); $('document').value = state.text;
    invalidate();
    try { JSON.parse(state.text); $('run').click(); }
    catch { status('Document restored. Fix JSON before generating.'); }
  },
  getView: () => view, getMode: () => mode, isMeshOnly: () => meshOnly,
  getPivot: () => {
    if (!result?.mesh || !view?.mesh?.vertices.length) return null;
    const lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity];
    for (const p of view.mesh.vertices) for (let i=0;i<3;i++) { lo[i]=Math.min(lo[i],p[i]); hi[i]=Math.max(hi[i],p[i]); }
    return lo.map((v,i)=>(v+hi[i])/2);
  }, read,
  write: doc => { clearExampleLink(); stopGeneration(); $('document').value = JSON.stringify(doc, null, 2); invalidate(); },
  generate: () => $('run').click()
});
installGallery(openCatalog);

const savedDocuments = {};
installWorkspaceBridge({
  mode: () => mode, view: () => view, result: () => result,
  document: () => { try { return read(); } catch { return null; } },
  execute: id => controls?.execute(id),
  openExample: openCatalog,
  generate: () => $('run').click(),
  setDocument: doc => {
    controls?.checkpoint(); clearExampleLink();
    const next = doc?.schema === 'geometry-compiler.pcb.v1' ? 'pcb' : 'cad';
    selectMode(next); $('document').value = JSON.stringify(doc, null, 2);
    status('Design ready. Generate to evaluate it.');
  },
  switchMode: next => {
    if (mode === next) return;
    try { savedDocuments[mode] = read(); } catch {}
    selectMode(next);
    if (savedDocuments[next]) $('document').value = JSON.stringify(savedDocuments[next], null, 2);
    $('run').click();
  },
  showPreview: mesh => { view?.update(mesh, null); view?.fit(mesh); result = { mesh:{}, previewOnly:true }; },
  showMesh: mesh => {
    stopGeneration(); invalidate(); meshOnly = true;
    view?.update(mesh, null);
    result = { stl: new Blob([Geometry.exportSTL(mesh)], { type:'model/stl' }) };
    $('stl').disabled = false; $('save').disabled = true;
    status('Mesh copy edited. Export STL to keep these edits.');
  }
});
