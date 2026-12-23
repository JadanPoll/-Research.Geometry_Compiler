// Shared interface between the CAD engine and the workspace layouts.
export function installWorkspaceBridge(api) {
  const clone = x => JSON.parse(JSON.stringify(x));
  let editMesh = null, selectedFace = null, past = [], future = [];
  const notify = () => window.dispatchEvent(new Event('geometry-workspace-change'));
  window.addEventListener('geometry-document-reset', () => { resetEdit(); notify(); });
  function setMesh(mesh, remember = true) {
    if (remember && editMesh) { past.push(clone(editMesh)); if (past.length > 30) past.shift(); future = []; }
    editMesh = clone(mesh); selectedFace = null;
    api.showMesh(editMesh);
    notify();
  }
  function resetEdit() { editMesh = null; selectedFace = null; past = []; future = []; }
  function snapshot() {
    return { mode: api.mode(), document: api.document(), mesh: api.view()?.mesh || null,
      selectedFace, editing: !!editMesh, generated: !!api.result(), result: api.result() };
  }
  window.GeometryWorkspace = {
    snapshot,
    execute: id => api.execute(id),
    openExample: id => { resetEdit(); api.openExample(id); notify(); },
    generate: () => { resetEdit(); api.generate(); notify(); },
    switchMode: next => { resetEdit(); api.switchMode(next); notify(); },
    replaceMesh: (mesh, remember = true) => setMesh(mesh, remember),
    previewMesh: mesh => { if (mesh) api.view()?.update(mesh, null); },
    setDocument: doc => { resetEdit(); api.setDocument(doc); notify(); },
    newCube: () => {
      resetEdit();
      api.setDocument({ schema:'geometry-compiler.cad.v1', parameters:{ size:20 },
        features:[{ id:'cube', op:'box', origin:[-10,-10,-10], width:'$size', depth:'$size', height:'$size' }], output:'cube' });
      api.showPreview(Geometry.box(20,20,20)); notify();
    },
    selectView: name => {
      const v = api.view(); if (!v) return;
      if (name === 'projection') v.toggleProjection(); else if (name === 'frame') v.fit(v.mesh); else v.setView(name);
    },
    appearance: name => { api.view()?.setAppearance(name); notify(); },
    beginMeshEdit: () => {
      const mesh = api.view()?.mesh;
      if (!mesh) throw Error('Generate or open a model first.');
      if (!editMesh) { setMesh(mesh, false); past = []; future = []; }
    },
    endMeshEdit: () => { selectedFace = null; api.view()?.setFace(null); notify(); },
    selectFace: index => {
      if (!editMesh) return;
      selectedFace = index; api.view()?.setFace(index); notify();
    },
    edit: (operation, axis, value, faceOnly = true) => {
      if (!editMesh) throw Error('Enter mesh editing first.');
      if (!Number.isFinite(value) || Math.abs(value) > 1e6) throw Error('Enter a finite value.');
      if (faceOnly && selectedFace === null) throw Error('Select a face first.');
      const next = clone(editMesh);
      if (operation === 'extrude') {
        if (selectedFace === null) throw Error('Select a face first.');
        Geometry.extrude(next, selectedFace, value);
      } else if (operation === 'scale' && axis === 'all') {
        for (const a of ['x','y','z']) Geometry.transform(next, operation, a, value, faceOnly ? selectedFace : null);
      } else {
        Geometry.transform(next, operation, axis, value, faceOnly ? selectedFace : null);
      }
      setMesh(next);
    },
    meshHistory: direction => {
      const from = direction === 'undo' ? past : future, to = direction === 'undo' ? future : past;
      if (!editMesh || !from.length) return false;
      to.push(clone(editMesh)); setMesh(from.pop(), false); return true;
    },
    hasMesh: () => !!editMesh,
    getMesh: () => editMesh ? clone(editMesh) : null,
    view: () => api.view()
  };
  window.addEventListener('geometry-pick', e => {
    if (editMesh && window.GeometryWorkspace.faceSelection) window.GeometryWorkspace.selectFace(e.detail);
  });
}
